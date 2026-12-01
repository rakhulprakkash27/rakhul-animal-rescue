import { Notification } from '../models/Notification.js'
import { RescueRequest } from '../models/RescueRequest.js'
import { User } from '../models/User.js'
import { rescueTeams } from './teamController.js'

const reportFields = 'reporterName reporterEmail phone animalType imagePath location description preferredTeamName status assignedTeamName createdAt updatedAt'

export async function getAdminDashboard(_request, response, next) {
	try {
		const [unreadCount, total, pendingVerification, verified, rejected, active, completed, totalUsers, rescueTeamsAvailable] =
			await Promise.all([
				Notification.countDocuments({ readAt: null }),
				RescueRequest.countDocuments(),
				RescueRequest.countDocuments({ verificationStatus: { $in: ['Pending Verification', 'Suspicious Image', 'Information Required'] } }),
				RescueRequest.countDocuments({ verificationStatus: 'Verified' }),
				RescueRequest.countDocuments({ status: 'Rejected' }),
				RescueRequest.countDocuments({ status: { $nin: ['Rescued', 'Completed', 'Rejected'] } }),
				RescueRequest.countDocuments({ status: { $in: ['Rescued', 'Completed'] } }),
				User.countDocuments({ role: 'user' }),
				Promise.resolve(rescueTeams.filter((team) => team.available).length),
			])
		return response.json({
			unreadCount,
			stats: { total, pendingVerification, verified, rejected, active, completed, totalUsers, rescueTeamsAvailable },
		})
	} catch (error) {
		return next(error)
	}
}

export async function listNotifications(_request, response, next) {
	try {
		const [entries, unreadCount] = await Promise.all([
			Notification.find()
				.sort({ createdAt: -1 })
				.limit(50)
				.populate({ path: 'request', select: reportFields })
				.lean(),
			Notification.countDocuments({ readAt: null }),
		])

		const notifications = entries
			.filter((entry) => entry.request)
			.map((entry) => ({
				id: String(entry._id),
				createdAt: entry.createdAt,
				readAt: entry.readAt,
				request: {
					id: String(entry.request._id),
					...entry.request,
				},
			}))

		return response.json({ notifications, unreadCount })
	} catch (error) {
		return next(error)
	}
}

export async function markNotificationRead(request, response, next) {
	try {
		const notification = await Notification.findByIdAndUpdate(
			request.params.notificationId,
			{ $set: { readAt: new Date() } },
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
		}).sort({ createdAt: -1 }).populate('duplicateMatchId')
		return response.json(reports)
	} catch (error) {
		return next(error)
	}
}

export async function approveVerification(request, response, next) {
	try {
		const report = await RescueRequest.findById(request.params.requestId)
		if (!report) return response.status(404).json({ message: 'Rescue report not found.' })
		report.verificationStatus = 'Verified'
		report.status = 'Verified'
		report.verificationReason = 'Approved by an administrator after review.'
		report.adminDecision = {
			adminId: request.user.id,
			decision: 'Approved',
			reason: String(request.body.reason || '').trim(),
			decidedAt: new Date(),
		}
		report.timeline.push({ step: 'Admin Review', at: new Date(), note: 'The uploaded image was approved by an administrator.' })
		await report.save()
		return response.json(report)
	} catch (error) {
		return next(error)
	}
}

export async function rejectVerification(request, response, next) {
	try {
		const reason = String(request.body.reason || '').trim()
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
		report.timeline.push({ step: 'Admin Review', at: new Date(), note: `Rejected: ${reason}` })
		await report.save()
		return response.json(report)
	} catch (error) {
		return next(error)
	}
}

export async function requestVerificationInfo(request, response, next) {
	try {
		const message = String(request.body.message || '').trim()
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
		report.timeline.push({ step: 'Admin Review', at: new Date(), note: `Additional information required: ${message}` })
		await report.save()
		return response.json(report)
	} catch (error) {
		return next(error)
	}
}
