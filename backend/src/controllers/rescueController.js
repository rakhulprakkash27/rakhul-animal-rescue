import { createHash, randomUUID } from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Notification } from '../models/Notification.js'
import { RescueRequest } from '../models/RescueRequest.js'
import { sendReportEmails } from '../services/notificationService.js'
import { rescueTeams } from './teamController.js'

const uploadsDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads')
const allowedStatuses = ['Submitted', 'Pending Verification', 'Verified', 'Alert Sent', 'Team Assigned', 'Accepted', 'Rescue in Progress', 'Rescued', 'Completed', 'Rejected']
const imageTypes = {
	'image/jpeg': 'jpg',
	'image/png': 'png',
	'image/webp': 'webp',
}
const maxImageBytes = 10 * 1024 * 1024

async function storeAnimalImage(dataUrl) {
	if (!dataUrl) return ''

	const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl)
	if (!match || !imageTypes[match[1]]) {
		const error = new Error('Upload a JPG, PNG, or WebP animal image.')
		error.status = 400
		throw error
	}

	const imageBuffer = Buffer.from(match[2], 'base64')
	if (!imageBuffer.length || imageBuffer.length > maxImageBytes) {
		const error = new Error('Animal images must be 10 MB or smaller.')
		error.status = 400
		throw error
	}
	const validSignature = match[1] === 'image/jpeg'
		? imageBuffer[0] === 0xff && imageBuffer[1] === 0xd8 && imageBuffer[2] === 0xff
		: match[1] === 'image/png'
			? imageBuffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
			: imageBuffer.subarray(0, 4).toString() === 'RIFF'
				&& imageBuffer.subarray(8, 12).toString() === 'WEBP'
	if (!validSignature) {
		const error = new Error('The image file does not match its selected image type.')
		error.status = 400
		throw error
	}

	const filename = `${randomUUID()}.${imageTypes[match[1]]}`
	await mkdir(uploadsDirectory, { recursive: true })
	await writeFile(path.join(uploadsDirectory, filename), imageBuffer, { flag: 'wx' })
	return `/uploads/${filename}`
}

async function removeStoredImage(imagePath) {
	if (!imagePath) return
	try {
		await unlink(path.join(uploadsDirectory, path.basename(imagePath)))
	} catch (error) {
		if (error.code !== 'ENOENT') console.error('Unable to remove unused report image:', error.message)
	}
}

function serializeReport(report) {
	return report.toJSON()
}

export async function listRescueRequests(_request, response, next) {
	try {
		const reports = await RescueRequest.find().sort({ createdAt: -1 }).limit(200)
		return response.json(reports)
	} catch (error) {
		return next(error)
	}
}

export async function listMyRescueRequests(request, response, next) {
	try {
		const reports = await RescueRequest.find({ owner: request.user.id }).sort({ createdAt: -1 })
		return response.json(reports)
	} catch (error) {
		return next(error)
	}
}

export async function getRescueRequest(request, response, next) {
	try {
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
		const [total, pending, completed, active, recent] = await Promise.all([
			RescueRequest.countDocuments({ owner }),
			RescueRequest.countDocuments({ owner, $or: [{ status: 'Pending Verification' }, { verificationStatus: 'Pending Verification' }] }),
			RescueRequest.countDocuments({ owner, status: { $in: ['Rescued', 'Completed'] } }),
			RescueRequest.countDocuments({ owner, status: { $nin: ['Rescued', 'Completed', 'Rejected'] } }),
			RescueRequest.find({ owner }).sort({ createdAt: -1 }).limit(5),
		])
		return response.json({ total, pending, completed, active, recentReports: recent })
	} catch (error) {
		return next(error)
	}
}

export async function createRescueRequest(request, response, next) {
	let imagePath = ''
	const body = request.body || {}
	const idempotencyKey = String(request.get('Idempotency-Key') || '')
	const animalType = String(body.animalType || '').trim()
	const phone = String(body.phone || '').trim()
	const location = String(body.location || '').trim()
	const description = String(body.description || '').trim()
	const animalCondition = String(body.animalCondition || '').trim()
	const emergencyLevel = String(body.emergencyLevel || 'Medium').trim()
	const preferredTeamId = String(body.preferredTeamId || '').trim()
	const preferredTeam = rescueTeams.find((team) => team.id === preferredTeamId)

	if (!/^[\w-]{16,80}$/.test(idempotencyKey)) {
		return response.status(400).json({ message: 'A valid submission key is required. Refresh the form and try again.' })
	}
	if (!animalType || animalType.length > 60 || !phone || phone.length > 40 || !location || location.length > 500) {
		return response.status(400).json({ message: 'Enter the animal type, a valid contact number, and the animal location.' })
	}
	if (description.length > 2000) {
		return response.status(400).json({ message: 'The condition description must be 2,000 characters or fewer.' })
	}
	if (!animalCondition || animalCondition.length > 60) {
		return response.status(400).json({ message: 'Select the animal condition.' })
	}
	if (!['Low', 'Medium', 'High', 'Critical'].includes(emergencyLevel)) {
		return response.status(400).json({ message: 'Choose a valid emergency level.' })
	}
	if (preferredTeamId && !preferredTeam) {
		return response.status(400).json({ message: 'Choose a valid preferred rescue team.' })
	}

	try {
		const existing = await RescueRequest.findOne({ idempotencyKey })
		if (existing) return response.status(200).json({ report: serializeReport(existing), duplicate: true })

		imagePath = await storeAnimalImage(body.imageDataUrl)
		let imageHash = ''
		let duplicateMatchId = null
		let duplicateSimilarity = null
		if (imagePath) {
			const { readFile } = await import('node:fs/promises')
			const imageBuffer = await readFile(path.join(uploadsDirectory, path.basename(imagePath)))
			imageHash = createHash('sha256').update(imageBuffer).digest('hex')
			const previousMatch = await RescueRequest.findOne({ imageHash, _id: { $ne: null } }).sort({ createdAt: -1 })
			if (previousMatch) {
				duplicateMatchId = previousMatch._id
				duplicateSimilarity = 100
			}
		}
		const requiresVerification = Boolean(duplicateMatchId)
		const report = await RescueRequest.create({
			owner: request.user.id,
			reporterName: request.user.name,
			reporterEmail: request.user.email,
			phone,
			animalType,
			animalCondition,
			emergencyLevel,
			imagePath,
			imageHash,
			duplicateMatchId,
			duplicateSimilarity,
			location,
			description,
			preferredTeamId,
			preferredTeamName: preferredTeam?.name || '',
			verificationStatus: requiresVerification ? 'Suspicious Image' : 'Verified',
			verificationReason: requiresVerification
				? 'The uploaded image exactly matches an image used in a previous rescue report.'
				: 'No duplicate image match was found.',
			status: requiresVerification ? 'Pending Verification' : 'Submitted',
			timeline: [
				{ step: 'Report Submitted', at: new Date(), note: 'The rescue report was created.' },
				{ step: 'Image Verification', at: new Date(), note: requiresVerification ? 'Waiting for image verification.' : 'No duplicate image match was found.' },
			],
			idempotencyKey,
		})

		let inAppNotification = true
		try {
			await Notification.create({ request: report._id })
		} catch (error) {
			inAppNotification = false
			console.error(`Unable to create in-app notification for report ${report.id}:`, error.message)
		}

		let email
		try {
			email = await sendReportEmails(serializeReport(report))
		} catch (error) {
			console.error(`Unable to initialize email notifications for report ${report.id}:`, error.message)
			email = { user: 'failed', team: 'failed' }
		}

		return response.status(201).json({
			report: serializeReport(report),
			notifications: { inApp: inAppNotification, email },
		})
	} catch (error) {
		if (error.code === 11000) {
			const existing = await RescueRequest.findOne({ idempotencyKey })
			if (existing) {
				await removeStoredImage(imagePath)
				return response.status(200).json({ report: serializeReport(existing), duplicate: true })
			}
		}

		await removeStoredImage(imagePath)
		return next(error)
	}
}

export async function updateRescueStatus(request, response, next) {
	const status = String(request.body.status || '')
	if (!allowedStatuses.includes(status)) {
		return response.status(400).json({ message: 'Choose a valid rescue status.' })
	}

	try {
		const updates = { status }
		if (status === 'Team Assigned' && request.body.assignedTeamName) {
			updates.assignedTeamName = String(request.body.assignedTeamName).trim().slice(0, 100)
		}
		const report = await RescueRequest.findByIdAndUpdate(
			request.params.requestId,
			{
				$set: updates,
				$push: { timeline: { step: status, at: new Date(), note: 'The rescue status was updated.' } },
			},
			{ new: true, runValidators: true },
		)
		if (!report) return response.status(404).json({ message: 'Rescue report not found.' })
		return response.json(report)
	} catch (error) {
		return next(error)
	}
}

export async function acceptRescueRequest(request, response, next) {
	const acceptingTeam = rescueTeams.find((team) => String(team.id) === String(request.body.teamId))
	if (!acceptingTeam) return response.status(404).json({ message: 'Rescue team not found.' })

	try {
		const report = await RescueRequest.findByIdAndUpdate(
			request.params.requestId,
			{ $set: { status: 'Team Assigned', assignedTeamName: acceptingTeam.name } },
			{ new: true, runValidators: true },
		)
		if (!report) return response.status(404).json({ message: 'Rescue report not found.' })
		return response.json(report)
	} catch (error) {
		return next(error)
	}
}
