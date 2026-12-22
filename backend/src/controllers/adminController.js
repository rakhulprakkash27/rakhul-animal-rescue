import { Notification } from '../models/Notification.js'
import { RescueRequest } from '../models/RescueRequest.js'
import { RescueTeam } from '../models/RescueTeam.js'
import { User } from '../models/User.js'
import { createAppNotification } from '../services/notificationService.js'
import { escapeRegex, isValidObjectId, normalizeString, parseCoordinates } from '../utils/validators.js'

const reportFields =
	'reporterName reporterEmail phone animalType animalCondition emergencyLevel imagePath location description preferredTeamName status assignedTeamName createdAt updatedAt'

export async function getAdminDashboard(_request, response, next) {
	try {
		const [
			unreadCount,
			total,
			pendingVerification,
			verified,
			rejected,
			pendingCount,
			acceptedCount,
			inProgressCount,
			completed,
			totalUsers,
			totalRescueUsers,
			rescueTeamsAvailable,
			totalTeams,
			recentReports,
		] = await Promise.all([
			Notification.countDocuments({ readAt: null, audience: { $in: ['admin', 'all'] } }),
			RescueRequest.countDocuments(),
			RescueRequest.countDocuments({
				verificationStatus: { $in: ['Pending Verification', 'Suspicious Image', 'Information Required'] },
			}),
			RescueRequest.countDocuments({ verificationStatus: 'Verified' }),
			RescueRequest.countDocuments({ status: 'Rejected' }),
			RescueRequest.countDocuments({
				status: { $in: ['Pending', 'Submitted', 'Pending Verification', 'Verified', 'Alert Sent'] },
			}),
			RescueRequest.countDocuments({ status: { $in: ['Accepted', 'Team Assigned'] } }),
			RescueRequest.countDocuments({ status: { $in: ['In Progress', 'Rescue in Progress'] } }),
			RescueRequest.countDocuments({ status: { $in: ['Rescued', 'Completed'] } }),
			User.countDocuments({ role: 'user' }),
			User.countDocuments({ role: 'rescue' }),
			RescueTeam.countDocuments({ available: true }),
			RescueTeam.countDocuments(),
			RescueRequest.find().sort({ createdAt: -1 }).limit(6),
		])

		const active = pendingCount + acceptedCount + inProgressCount
		return response.json({
			unreadCount,
			stats: {
				total,
				pendingVerification,
				verified,
				rejected,
				active,
				completed,
				totalUsers,
				totalRescueUsers,
				rescueTeamsAvailable,
				totalTeams,
				statusBreakdown: {
					pending: pendingCount,
					accepted: acceptedCount,
					inProgress: inProgressCount,
					rescued: completed,
					rejected,
				},
			},
			recentReports,
		})
	} catch (error) {
		return next(error)
	}
}

export async function listNotifications(_request, response, next) {
	try {
		const [entries, unreadCount] = await Promise.all([
			Notification.find({ audience: { $in: ['admin', 'rescue', 'all'] } })
				.sort({ createdAt: -1 })
				.limit(50)
				.populate({ path: 'request', select: reportFields })
				.lean(),
			Notification.countDocuments({ readAt: null, audience: { $in: ['admin', 'rescue', 'all'] } }),
		])

		const notifications = entries
			.filter((entry) => entry.request || entry.title)
			.map((entry) => ({
				id: String(entry._id),
				type: entry.type || 'new_report',
				title: entry.title || (entry.request ? `${entry.request.animalType} rescue request` : 'Notification'),
				message: entry.message || (entry.request ? entry.request.location : ''),
				createdAt: entry.createdAt,
				readAt: entry.readAt,
				request: entry.request
					? {
						id: String(entry.request._id),
						...entry.request,
					}
					: null,
			}))

		return response.json({ notifications, unreadCount })
	} catch (error) {
		return next(error)
	}
}

export async function markNotificationRead(request, response, next) {
	try {
		if (!isValidObjectId(request.params.notificationId)) {
			return response.status(400).json({ message: 'Invalid notification ID.' })
		}
		const notification = await Notification.findByIdAndUpdate(
			request.params.notificationId,
			{ $set: { readAt: new Date() }, $addToSet: { readBy: request.user.id } },
			{ new: true },
		)
		if (!notification) return response.status(404).json({ message: 'Notification not found.' })
		return response.json({ id: notification.id, readAt: notification.readAt })
	} catch (error) {
		return next(error)
	}
}

export async function listVerificationReports(_request, response, next) {
	try {
		const reports = await RescueRequest.find({
			verificationStatus: { $in: ['Pending Verification', 'Suspicious Image', 'Information Required'] },
		})
			.sort({ createdAt: -1 })
			.populate('duplicateMatchId', 'animalType location createdAt imagePath status')
		return response.json(reports)
	} catch (error) {
		return next(error)
	}
}

export async function approveVerification(request, response, next) {
	try {
		if (!isValidObjectId(request.params.requestId)) {
			return response.status(400).json({ message: 'Invalid rescue report ID.' })
		}
		const report = await RescueRequest.findById(request.params.requestId)
		if (!report) return response.status(404).json({ message: 'Rescue report not found.' })
		const reason = normalizeString(request.body?.reason, 500)
		report.verificationStatus = 'Verified'
		report.status = 'Pending'
		report.verificationReason = reason || 'Approved by an administrator after review.'
		report.adminDecision = {
			adminId: request.user.id,
			decision: 'Approved',
			reason,
			decidedAt: new Date(),
		}
		report.timeline.push({
			step: 'Admin Review: Approved',
			at: new Date(),
			note: reason || 'The uploaded image was approved by an administrator.',
			byName: request.user.name,
			byRole: request.user.role,
		})
		await report.save()

		await createAppNotification({
			requestId: report._id,
			recipient: report.owner,
			audience: 'user',
			type: 'verification',
			title: 'Your rescue report is verified',
			message: `Your ${report.animalType} report has been approved and queued for rescue teams.`,
		})
		return response.json(report)
	} catch (error) {
		return next(error)
	}
}

export async function rejectVerification(request, response, next) {
	try {
		if (!isValidObjectId(request.params.requestId)) {
			return response.status(400).json({ message: 'Invalid rescue report ID.' })
		}
		const reason = normalizeString(request.body?.reason, 500)
		if (!reason) return response.status(400).json({ message: 'Provide a rejection reason.' })
		const report = await RescueRequest.findById(request.params.requestId)
		if (!report) return response.status(404).json({ message: 'Rescue report not found.' })
		report.verificationStatus = 'Rejected'
		report.status = 'Rejected'
		report.verificationReason = reason
		report.adminDecision = {
			adminId: request.user.id,
			decision: 'Rejected',
			reason,
			decidedAt: new Date(),
		}
		report.timeline.push({
			step: 'Admin Review: Rejected',
			at: new Date(),
			note: `Rejected: ${reason}`,
			byName: request.user.name,
			byRole: request.user.role,
		})
		await report.save()

		await createAppNotification({
			requestId: report._id,
			recipient: report.owner,
			audience: 'user',
			type: 'verification',
			title: 'Rescue report could not be verified',
			message: reason,
		})
		return response.json(report)
	} catch (error) {
		return next(error)
	}
}

export async function requestVerificationInfo(request, response, next) {
	try {
		if (!isValidObjectId(request.params.requestId)) {
			return response.status(400).json({ message: 'Invalid rescue report ID.' })
		}
		const message = normalizeString(request.body?.message, 500)
		if (!message) return response.status(400).json({ message: 'Describe the additional information required.' })
		const report = await RescueRequest.findById(request.params.requestId)
		if (!report) return response.status(404).json({ message: 'Rescue report not found.' })
		report.verificationStatus = 'Information Required'
		report.status = 'Pending Verification'
		report.verificationReason = message
		report.adminDecision = {
			adminId: request.user.id,
			decision: 'Information Required',
			reason: message,
			decidedAt: new Date(),
		}
		report.timeline.push({
			step: 'Information Requested',
			at: new Date(),
			note: message,
			byName: request.user.name,
			byRole: request.user.role,
		})
		await report.save()

		await createAppNotification({
			requestId: report._id,
			recipient: report.owner,
			audience: 'user',
			type: 'verification',
			title: 'More details needed for your report',
			message,
		})
		return response.json(report)
	} catch (error) {
		return next(error)
	}
}

// Users management
export async function listUsers(request, response, next) {
	try {
		const filter = {}
		if (request.query.role && ['user', 'rescue', 'admin'].includes(String(request.query.role))) {
			filter.role = String(request.query.role)
		}
		if (request.query.search && String(request.query.search).trim()) {
			const regex = new RegExp(escapeRegex(String(request.query.search).trim()), 'i')
			filter.$or = [{ name: regex }, { email: regex }, { phone: regex }]
		}

		const users = await User.find(filter)
			.sort({ createdAt: -1 })
			.populate('team', 'name area')

		const userIds = users.map((u) => u._id)
		const reportCounts = await RescueRequest.aggregate([
			{ $match: { owner: { $in: userIds } } },
			{ $group: { _id: '$owner', count: { $sum: 1 } } },
		])
		const countMap = new Map(reportCounts.map((r) => [String(r._id), r.count]))

		const data = users.map((user) => ({
			...user.toJSON(),
			reportsCount: countMap.get(user.id) || 0,
		}))
		return response.json(data)
	} catch (error) {
		return next(error)
	}
}

export async function updateUserRole(request, response, next) {
	try {
		const { userId } = request.params
		if (!isValidObjectId(userId)) {
			return response.status(400).json({ message: 'Invalid user ID.' })
		}
		const role = String(request.body?.role || '')
		if (!['user', 'rescue', 'admin'].includes(role)) {
			return response.status(400).json({ message: 'Choose a valid role: user, rescue, or admin.' })
		}
		if (userId === request.user.id && role !== 'admin') {
			return response.status(400).json({ message: 'You cannot remove your own administrator access.' })
		}

		const update = { role }
		if (request.body?.teamId !== undefined) {
			update.team = request.body.teamId && isValidObjectId(request.body.teamId) ? request.body.teamId : null
		}

		const user = await User.findByIdAndUpdate(userId, { $set: update }, { new: true }).populate('team', 'name area')
		if (!user) return response.status(404).json({ message: 'User not found.' })
		return response.json(user.toJSON())
	} catch (error) {
		return next(error)
	}
}

export async function deleteUser(request, response, next) {
	try {
		const { userId } = request.params
		if (!isValidObjectId(userId)) {
			return response.status(400).json({ message: 'Invalid user ID.' })
		}
		if (userId === request.user.id) {
			return response.status(400).json({ message: 'You cannot delete your own account.' })
		}
		const deleted = await User.findByIdAndDelete(userId)
		if (!deleted) return response.status(404).json({ message: 'User not found.' })
		return response.json({ success: true, id: userId })
	} catch (error) {
		return next(error)
	}
}

// Rescue Teams management
export async function listAllTeams(_request, response, next) {
	try {
		const teams = await RescueTeam.find().sort({ createdAt: -1 }).populate('owner', 'name email')
		const teamIds = teams.map((t) => t._id)
		const caseCounts = await RescueRequest.aggregate([
			{ $match: { assignedTeam: { $in: teamIds } } },
			{
				$group: {
					_id: '$assignedTeam',
					total: { $sum: 1 },
					rescued: {
						$sum: { $cond: [{ $in: ['$status', ['Rescued', 'Completed']] }, 1, 0] },
					},
					active: {
						$sum: { $cond: [{ $not: [{ $in: ['$status', ['Rescued', 'Completed', 'Rejected']] }] }, 1, 0] },
					},
				},
			},
		])
		const countMap = new Map(caseCounts.map((c) => [String(c._id), c]))

		const result = teams.map((team) => {
			const json = team.toJSON()
			const counts = countMap.get(json.id) || { total: 0, rescued: 0, active: 0 }
			return { ...json, stats: counts }
		})
		return response.json(result)
	} catch (error) {
		return next(error)
	}
}

export async function createTeam(request, response, next) {
	try {
		const body = request.body || {}
		const name = normalizeString(body.name, 120)
		const area = normalizeString(body.area, 120)
		const city = normalizeString(body.city, 100)
		const address = normalizeString(body.address, 300)
		const phone = normalizeString(body.phone, 40)
		const email = normalizeString(body.email, 254).toLowerCase()
		const description = normalizeString(body.description, 1000)
		const available = body.available !== false
		const verified = body.verified !== false
		const coordinates = parseCoordinates(body.coordinates)
		const specialties = Array.isArray(body.specialties)
			? body.specialties.map((s) => normalizeString(s, 40)).filter(Boolean)
			: ['Dog', 'Cat']

		if (!name || !area) {
			return response.status(400).json({ message: 'Team name and service area are required.' })
		}

		const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'rescue-team'
		const existingSlug = await RescueTeam.findOne({ slug: slugBase })
		const slug = existingSlug ? `${slugBase}-${Date.now().toString().slice(-5)}` : slugBase

		const team = await RescueTeam.create({
			name,
			slug,
			area,
			city,
			address,
			phone,
			email,
			description,
			specialties: specialties.length ? specialties : ['Dog', 'Cat'],
			coordinates: coordinates || { lat: null, lng: null },
			available,
			verified,
		})
		return response.status(201).json(team.toJSON())
	} catch (error) {
		if (error.code === 11000) {
			return response.status(409).json({ message: 'A rescue team with that name already exists.' })
		}
		return next(error)
	}
}

export async function updateTeam(request, response, next) {
	try {
		const { teamId } = request.params
		if (!isValidObjectId(teamId)) {
			return response.status(400).json({ message: 'Invalid team ID.' })
		}
		const body = request.body || {}
		const updates = {}
		if (body.name !== undefined) updates.name = normalizeString(body.name, 120)
		if (body.area !== undefined) updates.area = normalizeString(body.area, 120)
		if (body.city !== undefined) updates.city = normalizeString(body.city, 100)
		if (body.address !== undefined) updates.address = normalizeString(body.address, 300)
		if (body.phone !== undefined) updates.phone = normalizeString(body.phone, 40)
		if (body.email !== undefined) updates.email = normalizeString(body.email, 254).toLowerCase()
		if (body.description !== undefined) updates.description = normalizeString(body.description, 1000)
		if (typeof body.available === 'boolean') updates.available = body.available
		if (typeof body.verified === 'boolean') updates.verified = body.verified
		if (Array.isArray(body.specialties)) {
			updates.specialties = body.specialties.map((s) => normalizeString(s, 40)).filter(Boolean)
		}
		if (body.coordinates !== undefined) {
			const coords = parseCoordinates(body.coordinates)
			if (coords) updates.coordinates = coords
		}

		const team = await RescueTeam.findByIdAndUpdate(teamId, { $set: updates }, { new: true, runValidators: true })
		if (!team) return response.status(404).json({ message: 'Rescue team not found.' })
		return response.json(team.toJSON())
	} catch (error) {
		return next(error)
	}
}

export async function deleteTeam(request, response, next) {
	try {
		const { teamId } = request.params
		if (!isValidObjectId(teamId)) {
			return response.status(400).json({ message: 'Invalid team ID.' })
		}
		const deleted = await RescueTeam.findByIdAndDelete(teamId)
		if (!deleted) return response.status(404).json({ message: 'Rescue team not found.' })
		await User.updateMany({ team: teamId }, { $set: { team: null } })
		return response.json({ success: true, id: teamId })
	} catch (error) {
		return next(error)
	}
}
