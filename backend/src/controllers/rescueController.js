import { createHash, randomUUID } from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
	deleteCloudinaryImage,
	isCloudinaryConfigured,
	uploadBufferToCloudinary,
} from '../config/cloudinary.js'
import { Notification } from '../models/Notification.js'
import { RescueRequest } from '../models/RescueRequest.js'
import { RescueTeam } from '../models/RescueTeam.js'
import { User } from '../models/User.js'
import { createAppNotification, sendReportEmails } from '../services/notificationService.js'
import { emitAll, emitToRooms } from '../socket/socket.js'
import {
	ALL_STATUSES,
	ALLOWED_IMAGE_MIME_TYPES,
	ANIMAL_CONDITIONS,
	EMERGENCY_LEVELS,
	MAX_IMAGE_BYTES,
	escapeRegex,
	isValidObjectId,
	normalizeString,
	parseCoordinates,
	validateImageSignature,
} from '../utils/validators.js'

const uploadsDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads')

async function storeImageBuffer(buffer, mimeType) {
	if (!ALLOWED_IMAGE_MIME_TYPES[mimeType]) {
		const error = new Error('Upload a JPG, PNG, or WebP animal image.')
		error.status = 400
		throw error
	}
	if (!buffer.length || buffer.length > MAX_IMAGE_BYTES) {
		const error = new Error('Animal images must be 10 MB or smaller.')
		error.status = 400
		throw error
	}
	if (!validateImageSignature(buffer, mimeType)) {
		const error = new Error('The image file does not match its selected image type.')
		error.status = 400
		throw error
	}

	const imageHash = createHash('sha256').update(buffer).digest('hex')

	// Prefer Cloudinary for permanent cloud storage (ideal for Render/Vercel deployments)
	if (isCloudinaryConfigured()) {
		const uploaded = await uploadBufferToCloudinary(buffer, 'animal-rescue-connection')
		return {
			imagePath: uploaded.url,
			imagePublicId: uploaded.publicId,
			imageStorage: 'cloudinary',
			imageHash,
		}
	}

	// Guard against read-only serverless filesystems (e.g. Vercel Functions)
	if (process.env.VERCEL === '1') {
		const error = new Error('Image storage is not configured on this server. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.')
		error.status = 503
		throw error
	}

	// Graceful local storage fallback for dev when Cloudinary env vars are unset
	const filename = `${randomUUID()}.${ALLOWED_IMAGE_MIME_TYPES[mimeType]}`
	await mkdir(uploadsDirectory, { recursive: true })
	await writeFile(path.join(uploadsDirectory, filename), buffer, { flag: 'wx' })
	return {
		imagePath: `/uploads/${filename}`,
		imagePublicId: '',
		imageStorage: 'local',
		imageHash,
	}
}

async function storeAnimalImageFromRequest(request) {
	// Option 1: multipart/form-data via multer
	if (request.file?.buffer) {
		return storeImageBuffer(request.file.buffer, request.file.mimetype)
	}

	// Option 2: base64 imageDataUrl in JSON
	const dataUrl = request.body?.imageDataUrl
	if (!dataUrl) {
		return { imagePath: '', imagePublicId: '', imageStorage: '', imageHash: '' }
	}

	const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl)
	if (!match || !ALLOWED_IMAGE_MIME_TYPES[match[1]]) {
		const error = new Error('Upload a JPG, PNG, or WebP animal image.')
		error.status = 400
		throw error
	}

	const buffer = Buffer.from(match[2], 'base64')
	return storeImageBuffer(buffer, match[1])
}

async function removeStoredImage(stored) {
	if (!stored?.imagePath) return
	if (stored.imageStorage === 'cloudinary' && stored.imagePublicId) {
		await deleteCloudinaryImage(stored.imagePublicId)
		return
	}
	if (stored.imageStorage === 'local') {
		try {
			await unlink(path.join(uploadsDirectory, path.basename(stored.imagePath)))
		} catch (error) {
			if (error.code !== 'ENOENT') console.error('Unable to remove unused report image:', error.message)
		}
	}
}

function serializeReport(report) {
	return report.toJSON()
}

export async function getPublicStats(_request, response, next) {
	try {
		const [totalReports, rescuedCount, activeRescues, teamCount, userCount] = await Promise.all([
			RescueRequest.countDocuments({ status: { $ne: 'Rejected' } }),
			RescueRequest.countDocuments({ status: { $in: ['Rescued', 'Completed'] } }),
			RescueRequest.countDocuments({ status: { $nin: ['Rescued', 'Completed', 'Rejected'] } }),
			RescueTeam.countDocuments({ available: true }),
			User.countDocuments({ role: 'user' }),
		])
		const successRate = totalReports > 0 ? Math.round((rescuedCount / totalReports) * 100) : 0
		return response.json({
			totalReports,
			rescuedCount,
			activeRescues,
			teamCount,
			userCount,
			successRate,
		})
	} catch (error) {
		return next(error)
	}
}

export async function listRescueRequests(request, response, next) {
	try {
		const { search, status, animalType, emergencyLevel, assignedTeamId, scope } = request.query
		const filter = {}

		if (status && status !== 'all') {
			if (status === 'Pending') {
				filter.status = { $in: ['Pending', 'Submitted', 'Pending Verification', 'Verified', 'Alert Sent'] }
			} else if (status === 'Accepted') {
				filter.status = { $in: ['Accepted', 'Team Assigned'] }
			} else if (status === 'In Progress') {
				filter.status = { $in: ['In Progress', 'Rescue in Progress'] }
			} else if (status === 'Rescued') {
				filter.status = { $in: ['Rescued', 'Completed'] }
			} else {
				filter.status = String(status)
			}
		}

		if (animalType) filter.animalType = String(animalType)
		if (emergencyLevel) filter.emergencyLevel = String(emergencyLevel)

		if (assignedTeamId === 'unassigned') {
			filter.assignedTeam = null
		} else if (assignedTeamId && isValidObjectId(assignedTeamId)) {
			filter.assignedTeam = assignedTeamId
		}

		// Rescue team view scope shortcuts
		if (request.user.role === 'rescue' && scope === 'assigned' && request.user.teamId) {
			filter.assignedTeam = request.user.teamId
		} else if (request.user.role === 'rescue' && scope === 'open') {
			filter.$or = [
				{ assignedTeam: null },
				...(request.user.teamId ? [{ assignedTeam: request.user.teamId }] : []),
			]
			filter.status = filter.status || { $nin: ['Rejected'] }
		}

		if (search && String(search).trim()) {
			const regex = new RegExp(escapeRegex(String(search).trim()), 'i')
			const searchClause = [
				{ location: regex },
				{ animalType: regex },
				{ reporterName: regex },
				{ assignedTeamName: regex },
				{ description: regex },
			]
			if (isValidObjectId(String(search).trim())) {
				searchClause.push({ _id: String(search).trim() })
			}
			filter.$and = [...(filter.$and || []), { $or: searchClause }]
		}

		const limit = Math.min(Math.max(Number(request.query.limit) || 200, 1), 500)
		const reports = await RescueRequest.find(filter).sort({ createdAt: -1 }).limit(limit)
		return response.json(reports)
	} catch (error) {
		return next(error)
	}
}

export async function listMyRescueRequests(request, response, next) {
	try {
		const { search, status } = request.query
		const filter = { owner: request.user.id }

		if (status && status !== 'all') {
			if (status === 'Pending') {
				filter.status = { $in: ['Pending', 'Submitted', 'Pending Verification', 'Verified', 'Alert Sent'] }
			} else if (status === 'Accepted') {
				filter.status = { $in: ['Accepted', 'Team Assigned'] }
			} else if (status === 'In Progress') {
				filter.status = { $in: ['In Progress', 'Rescue in Progress'] }
			} else if (status === 'Rescued') {
				filter.status = { $in: ['Rescued', 'Completed'] }
			} else {
				filter.status = String(status)
			}
		}

		if (search && String(search).trim()) {
			const regex = new RegExp(escapeRegex(String(search).trim()), 'i')
			const searchClause = [
				{ location: regex },
				{ animalType: regex },
				{ description: regex },
				{ assignedTeamName: regex },
			]
			if (isValidObjectId(String(search).trim())) {
				searchClause.push({ _id: String(search).trim() })
			}
			filter.$or = searchClause
		}

		const reports = await RescueRequest.find(filter).sort({ createdAt: -1 })
		return response.json(reports)
	} catch (error) {
		return next(error)
	}
}

export async function getRescueRequest(request, response, next) {
	try {
		if (!isValidObjectId(request.params.requestId)) {
			return response.status(400).json({ message: 'Invalid rescue report ID.' })
		}
		const report = await RescueRequest.findById(request.params.requestId)
		if (!report) return response.status(404).json({ message: 'Rescue report not found.' })

		if (request.user.role === 'user' && String(report.owner) !== request.user.id) {
			return response.status(403).json({ message: 'You do not have permission to view this rescue report.' })
		}

		return response.json(report)
	} catch (error) {
		return next(error)
	}
}

export async function getMyDashboard(request, response, next) {
	try {
		const owner = request.user.id
		const [total, pending, accepted, inProgress, completed, recent] = await Promise.all([
			RescueRequest.countDocuments({ owner }),
			RescueRequest.countDocuments({
				owner,
				status: { $in: ['Pending', 'Submitted', 'Pending Verification', 'Verified', 'Alert Sent'] },
			}),
			RescueRequest.countDocuments({ owner, status: { $in: ['Accepted', 'Team Assigned'] } }),
			RescueRequest.countDocuments({ owner, status: { $in: ['In Progress', 'Rescue in Progress'] } }),
			RescueRequest.countDocuments({ owner, status: { $in: ['Rescued', 'Completed'] } }),
			RescueRequest.find({ owner }).sort({ createdAt: -1 }).limit(6),
		])
		const active = pending + accepted + inProgress
		return response.json({
			total,
			pending,
			accepted,
			inProgress,
			completed,
			active,
			recentReports: recent,
		})
	} catch (error) {
		return next(error)
	}
}

export async function createRescueRequest(request, response, next) {
	let storedImage = { imagePath: '', imagePublicId: '', imageStorage: '', imageHash: '' }
	const body = request.body || {}
	const idempotencyKey = String(request.get('Idempotency-Key') || body.idempotencyKey || randomUUID())
	const animalType = normalizeString(body.animalType, 60)
	const phone = normalizeString(body.phone, 40)
	const location = normalizeString(body.location, 500)
	const description = normalizeString(body.description, 2000)
	const animalCondition = normalizeString(body.animalCondition || 'Injured', 60)
	const emergencyLevel = normalizeString(body.emergencyLevel || 'Medium', 20)
	const preferredTeamId = normalizeString(body.preferredTeamId, 80)
	const coordinates = parseCoordinates(body.coordinates)

	if (!/^[\w-]{16,80}$/.test(idempotencyKey)) {
		return response.status(400).json({ message: 'A valid submission key is required. Refresh the form and try again.' })
	}
	if (!animalType || !phone || !location) {
		return response.status(400).json({ message: 'Enter the animal type, a valid contact number, and the animal location.' })
	}
	if (!ANIMAL_CONDITIONS.includes(animalCondition)) {
		return response.status(400).json({ message: 'Select a valid animal condition.' })
	}
	if (!EMERGENCY_LEVELS.includes(emergencyLevel)) {
		return response.status(400).json({ message: 'Choose a valid emergency level.' })
	}

	try {
		const existing = await RescueRequest.findOne({ idempotencyKey })
		if (existing) {
			return response.status(200).json({ report: serializeReport(existing), duplicate: true })
		}

		let preferredTeam = null
		if (preferredTeamId) {
			preferredTeam = isValidObjectId(preferredTeamId)
				? await RescueTeam.findById(preferredTeamId)
				: await RescueTeam.findOne({ slug: preferredTeamId })
			if (!preferredTeam) {
				return response.status(400).json({ message: 'Choose a valid preferred rescue team.' })
			}
		}

		storedImage = await storeAnimalImageFromRequest(request)

		let duplicateMatchId = null
		let duplicateSimilarity = null
		if (storedImage.imageHash) {
			const previousMatch = await RescueRequest.findOne({ imageHash: storedImage.imageHash }).sort({ createdAt: -1 })
			if (previousMatch) {
				duplicateMatchId = previousMatch._id
				duplicateSimilarity = 100
			}
		}

		const requiresVerification = Boolean(duplicateMatchId)
		const initialStatus = requiresVerification ? 'Pending Verification' : 'Pending'

		const report = await RescueRequest.create({
			owner: request.user.id,
			reporterName: request.user.name,
			reporterEmail: request.user.email,
			phone,
			animalType,
			animalCondition,
			emergencyLevel,
			imagePath: storedImage.imagePath,
			imagePublicId: storedImage.imagePublicId,
			imageStorage: storedImage.imageStorage,
			imageHash: storedImage.imageHash,
			duplicateMatchId,
			duplicateSimilarity,
			location,
			coordinates: coordinates || { lat: null, lng: null },
			description,
			preferredTeamId: preferredTeam ? preferredTeam.id : '',
			preferredTeamName: preferredTeam?.name || '',
			verificationStatus: requiresVerification ? 'Suspicious Image' : 'Verified',
			verificationReason: requiresVerification
				? 'The uploaded image matches an image used in a previous rescue report.'
				: 'No duplicate image match was found.',
			status: initialStatus,
			timeline: [
				{
					step: 'Report Submitted',
					at: new Date(),
					note: `Reported by ${request.user.name} (${emergencyLevel} priority).`,
					byName: request.user.name,
					byRole: request.user.role,
				},
				{
					step: 'Image Verification',
					at: new Date(),
					note: requiresVerification
						? 'Flagged for admin review (duplicate image detected).'
						: storedImage.imagePath
							? `Verified and stored${storedImage.imageStorage === 'cloudinary' ? ' on Cloudinary' : ''}.`
							: 'No image attached.',
					byName: 'System',
					byRole: 'system',
				},
			],
			idempotencyKey,
		})

		const serialized = serializeReport(report)

		// Create real-time in-app notifications
		const inAppNotification = await createAppNotification({
			requestId: report._id,
			audience: 'admin',
			team: preferredTeam?._id || null,
			type: requiresVerification ? 'verification' : 'new_report',
			title: requiresVerification
				? `Review needed: ${animalType} report`
				: `New ${emergencyLevel} priority ${animalType} rescue`,
			message: `${location} · Reported by ${request.user.name}`,
		})

		emitToRooms(['role:admin', 'role:rescue'], 'rescue:created', serialized)

		// Send confirmation & rescue alert emails (best-effort)
		let email
		try {
			email = await sendReportEmails(serialized)
		} catch (error) {
			console.error(`Unable to initialize email notifications for report ${report.id}:`, error.message)
			email = { user: 'failed', team: 'failed' }
		}

		return response.status(201).json({
			report: serialized,
			notifications: { inApp: Boolean(inAppNotification), email },
		})
	} catch (error) {
		if (error.code === 11000) {
			const existing = await RescueRequest.findOne({ idempotencyKey })
			if (existing) {
				await removeStoredImage(storedImage)
				return response.status(200).json({ report: serializeReport(existing), duplicate: true })
			}
		}
		await removeStoredImage(storedImage)
		return next(error)
	}
}

export async function updateRescueStatus(request, response, next) {
	if (!isValidObjectId(request.params.requestId)) {
		return response.status(400).json({ message: 'Invalid rescue report ID.' })
	}

	const status = normalizeString(request.body?.status, 40)
	const note = normalizeString(request.body?.note, 400)

	if (!ALL_STATUSES.includes(status)) {
		return response.status(400).json({ message: 'Choose a valid rescue status.' })
	}

	try {
		const report = await RescueRequest.findById(request.params.requestId)
		if (!report) return response.status(404).json({ message: 'Rescue report not found.' })

		report.status = status

		// Optionally assign team inline
		if (request.body?.assignedTeamId && isValidObjectId(request.body.assignedTeamId)) {
			const team = await RescueTeam.findById(request.body.assignedTeamId)
			if (team) {
				report.assignedTeam = team._id
				report.assignedTeamName = team.name
			}
		} else if (request.body?.assignedTeamName) {
			report.assignedTeamName = normalizeString(request.body.assignedTeamName, 120)
		} else if (request.user.role === 'rescue' && !report.assignedTeam && request.user.teamId) {
			const team = await RescueTeam.findById(request.user.teamId)
			if (team) {
				report.assignedTeam = team._id
				report.assignedTeamName = team.name
			}
		}

		report.timeline.push({
			step: status,
			at: new Date(),
			note: note || `Status updated to ${status} by ${request.user.name}.`,
			byName: request.user.name,
			byRole: request.user.role,
		})

		await report.save()
		const serialized = serializeReport(report)

		// Notify report owner in real-time
		await createAppNotification({
			requestId: report._id,
			recipient: report.owner,
			audience: 'user',
			type: 'status_update',
			title: `Status update: ${status}`,
			message: `Your ${report.animalType} report at ${report.location} is now "${status}".${report.assignedTeamName ? ` Team: ${report.assignedTeamName}.` : ''}`,
		})

		emitAll('rescue:updated', { id: serialized.id, status: serialized.status, assignedTeamName: serialized.assignedTeamName })
		return response.json(serialized)
	} catch (error) {
		return next(error)
	}
}

export async function assignTeamToRequest(request, response, next) {
	if (!isValidObjectId(request.params.requestId)) {
		return response.status(400).json({ message: 'Invalid rescue report ID.' })
	}

	const teamId = normalizeString(request.body?.teamId, 80)
	const note = normalizeString(request.body?.note, 400)
	if (!teamId) return response.status(400).json({ message: 'Choose a rescue team to assign.' })

	try {
		const team = isValidObjectId(teamId)
			? await RescueTeam.findById(teamId)
			: await RescueTeam.findOne({ slug: teamId })
		if (!team) return response.status(404).json({ message: 'Rescue team not found.' })

		const report = await RescueRequest.findById(request.params.requestId)
		if (!report) return response.status(404).json({ message: 'Rescue report not found.' })

		report.assignedTeam = team._id
		report.assignedTeamName = team.name
		if (['Pending', 'Submitted', 'Verified', 'Alert Sent'].includes(report.status)) {
			report.status = 'Accepted'
		}
		report.timeline.push({
			step: 'Team Assigned',
			at: new Date(),
			note: note || `Assigned to ${team.name} (${team.area}) by ${request.user.name}.`,
			byName: request.user.name,
			byRole: request.user.role,
		})
		await report.save()
		const serialized = serializeReport(report)

		await Promise.all([
			createAppNotification({
				requestId: report._id,
				recipient: report.owner,
				audience: 'user',
				type: 'team_assigned',
				title: `Rescue team assigned: ${team.name}`,
				message: `${team.name} (${team.area}) has been assigned to your ${report.animalType} report.`,
			}),
			createAppNotification({
				requestId: report._id,
				team: team._id,
				audience: 'rescue',
				type: 'team_assigned',
				title: `New assignment: ${report.animalType} rescue`,
				message: `${report.location} (${report.emergencyLevel} priority) assigned to ${team.name}.`,
			}),
		])

		emitToRooms([`user:${String(report.owner)}`, `team:${team.id}`, 'role:admin'], 'rescue:assigned', serialized)
		return response.json(serialized)
	} catch (error) {
		return next(error)
	}
}

export async function acceptRescueRequest(request, response, next) {
	if (!isValidObjectId(request.params.requestId)) {
		return response.status(400).json({ message: 'Invalid rescue report ID.' })
	}

	try {
		const requestedTeamId = request.body?.teamId || request.user.teamId
		let acceptingTeam = null

		if (requestedTeamId) {
			acceptingTeam = isValidObjectId(requestedTeamId)
				? await RescueTeam.findById(requestedTeamId)
				: await RescueTeam.findOne({ slug: requestedTeamId })
		}
		if (!acceptingTeam) {
			acceptingTeam = await RescueTeam.findOne({
				$or: [{ owner: request.user.id }, { members: request.user.id }],
			})
		}

		const report = await RescueRequest.findById(request.params.requestId)
		if (!report) return response.status(404).json({ message: 'Rescue report not found.' })

		const teamName = acceptingTeam?.name || request.user.name
		if (acceptingTeam) report.assignedTeam = acceptingTeam._id
		report.assignedTeamName = teamName
		report.status = 'Accepted'
		report.timeline.push({
			step: 'Accepted',
			at: new Date(),
			note: `Accepted by ${teamName}. Rescue team is preparing to respond.`,
			byName: request.user.name,
			byRole: request.user.role,
		})
		await report.save()
		const serialized = serializeReport(report)

		await createAppNotification({
			requestId: report._id,
			recipient: report.owner,
			audience: 'user',
			type: 'status_update',
			title: `Request accepted by ${teamName}`,
			message: `${teamName} has accepted your ${report.animalType} rescue request at ${report.location}.`,
		})

		emitToRooms([`user:${String(report.owner)}`, 'role:admin', 'role:rescue'], 'rescue:updated', serialized)
		return response.json(serialized)
	} catch (error) {
		return next(error)
	}
}

export async function listMyNotifications(request, response, next) {
	try {
		let query = {}
		if (request.user.role === 'admin') {
			query = { audience: { $in: ['admin', 'rescue', 'all'] } }
		} else if (request.user.role === 'rescue') {
			query = {
				$or: [
					{ recipient: request.user.id },
					{ audience: 'rescue', team: null },
					...(request.user.teamId ? [{ team: request.user.teamId }] : []),
				],
			}
		} else {
			query = { recipient: request.user.id }
		}

		const entries = await Notification.find(query)
			.sort({ createdAt: -1 })
			.limit(40)
			.populate({
				path: 'request',
				select: 'animalType location status emergencyLevel imagePath reporterName createdAt assignedTeamName',
			})
			.lean()

		const userIdStr = String(request.user.id)
		const notifications = entries.map((entry) => {
			const isRead = Boolean(entry.readAt) || (Array.isArray(entry.readBy) && entry.readBy.some((id) => String(id) === userIdStr))
			return {
				id: String(entry._id),
				type: entry.type,
				title: entry.title || (entry.request ? `${entry.request.animalType} rescue request` : 'Notification'),
				message: entry.message || (entry.request ? entry.request.location : ''),
				createdAt: entry.createdAt,
				readAt: isRead ? (entry.readAt || entry.updatedAt || entry.createdAt) : null,
				request: entry.request
					? {
						id: String(entry.request._id),
						animalType: entry.request.animalType,
						location: entry.request.location,
						status: entry.request.status,
						emergencyLevel: entry.request.emergencyLevel,
						imagePath: entry.request.imagePath,
						reporterName: entry.request.reporterName,
						assignedTeamName: entry.request.assignedTeamName,
						createdAt: entry.request.createdAt,
					}
					: null,
			}
		})

		const unreadCount = notifications.filter((n) => !n.readAt).length
		return response.json({ notifications, unreadCount })
	} catch (error) {
		return next(error)
	}
}

export async function markMyNotificationRead(request, response, next) {
	try {
		if (!isValidObjectId(request.params.notificationId)) {
			return response.status(400).json({ message: 'Invalid notification ID.' })
		}
		const notification = await Notification.findByIdAndUpdate(
			request.params.notificationId,
			{ $addToSet: { readBy: request.user.id }, $set: { readAt: new Date() } },
			{ new: true },
		)
		if (!notification) return response.status(404).json({ message: 'Notification not found.' })
		return response.json({ id: notification.id, readAt: notification.readAt })
	} catch (error) {
		return next(error)
	}
}

export async function markAllNotificationsRead(request, response, next) {
	try {
		let query = {}
		if (request.user.role === 'admin') {
			query = { audience: { $in: ['admin', 'rescue', 'all'] } }
		} else if (request.user.role === 'rescue') {
			query = {
				$or: [
					{ recipient: request.user.id },
					{ audience: 'rescue', team: null },
					...(request.user.teamId ? [{ team: request.user.teamId }] : []),
				],
			}
		} else {
			query = { recipient: request.user.id }
		}
		await Notification.updateMany(query, {
			$addToSet: { readBy: request.user.id },
			$set: { readAt: new Date() },
		})
		return response.json({ success: true })
	} catch (error) {
		return next(error)
	}
}
