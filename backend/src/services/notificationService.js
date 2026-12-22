import nodemailer from 'nodemailer'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Notification } from '../models/Notification.js'
import { emitToRooms } from '../socket/socket.js'

const uploadsDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads')

function escapeHtml(value = '') {
	return String(value).replace(/[&<>"']/g, (character) => ({
		'&': '&amp;',
		'<': '&lt;',
		'>': '&gt;',
		'"': '&quot;',
		"'": '&#39;',
	})[character])
}

function createTransport() {
	const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env
	if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null

	const port = Number(SMTP_PORT || 587)
	if (!Number.isInteger(port) || port < 1 || port > 65535) {
		throw new Error('SMTP_PORT must be a valid TCP port.')
	}

	return nodemailer.createTransport({
		host: SMTP_HOST,
		port,
		secure: port === 465,
		auth: { user: SMTP_USER, pass: SMTP_PASS },
		connectionTimeout: 8000,
		greetingTimeout: 8000,
		socketTimeout: 12000,
	})
}

function reportFields(report) {
	const coordsText = report.coordinates?.lat != null && report.coordinates?.lng != null
		? `${report.coordinates.lat}, ${report.coordinates.lng}`
		: ''
	return [
		['Report ID', report.id || report._id],
		['Animal type', report.animalType],
		['Condition', report.animalCondition || 'Injured'],
		['Emergency level', report.emergencyLevel || 'Medium'],
		['Location', report.location],
		...(coordsText ? [['GPS Coordinates', coordsText]] : []),
		['Description', report.description || 'No description provided'],
		['Preferred team', report.preferredTeamName || 'Nearest available team'],
		['Reporter', report.reporterName],
		['Contact', `${report.phone} · ${report.reporterEmail}`],
		['Submitted', new Date(report.createdAt).toLocaleString('en-US', { timeZone: 'UTC' }) + ' UTC'],
	]
}

function isRemoteUrl(value = '') {
	return /^https?:\/\//i.test(value)
}

function imageAttachment(report) {
	if (!report.imagePath || isRemoteUrl(report.imagePath)) return []
	const imageName = path.basename(report.imagePath)
	return [{
		filename: imageName,
		path: path.join(uploadsDirectory, imageName),
		cid: 'animal-report-image',
		contentDisposition: 'inline',
	}]
}

async function attemptEmail(transport, options, reportId, recipientType) {
	if (!transport || !options.to || (Array.isArray(options.to) && !options.to.length)) {
		return 'not_configured'
	}

	try {
		await transport.sendMail(options)
		return 'sent'
	} catch (error) {
		console.error(`Unable to send ${recipientType} rescue notification for report ${reportId}:`, error.message)
		return 'failed'
	}
}

export async function createAppNotification({
	requestId = null,
	recipient = null,
	team = null,
	audience = 'admin',
	type = 'new_report',
	title = 'Rescue update',
	message = '',
}) {
	try {
		const notification = await Notification.create({
			request: requestId,
			recipient,
			team,
			audience,
			type,
			title,
			message,
		})

		const payload = {
			id: notification.id,
			type,
			title,
			message,
			requestId: requestId ? String(requestId) : null,
			createdAt: notification.createdAt,
			readAt: null,
		}

		if (recipient) {
			emitToRooms(`user:${String(recipient)}`, 'notification:new', payload)
		} else if (audience === 'admin') {
			emitToRooms('role:admin', 'notification:new', payload)
		} else if (audience === 'rescue') {
			const rooms = team ? [`team:${String(team)}`, 'role:admin'] : ['role:rescue']
			emitToRooms(rooms, 'notification:new', payload)
		}
		return notification
	} catch (error) {
		console.error('Unable to create in-app notification:', error.message)
		return null
	}
}

export async function sendReportEmails(report) {
	const transport = createTransport()
	const from = process.env.SMTP_FROM || process.env.SMTP_USER
	const teamRecipients = String(process.env.RESCUE_TEAM_EMAIL || '')
		.split(',')
		.map((email) => email.trim())
		.filter(Boolean)
	const fields = reportFields(report)
	const text = fields.map(([label, value]) => `${label}: ${value}`).join('\n')
	const htmlFields = fields
		.map(([label, value]) => `<p><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}</p>`)
		.join('')
	const attachments = imageAttachment(report)
	const imageHtml = report.imagePath
		? isRemoteUrl(report.imagePath)
			? `<img src="${escapeHtml(report.imagePath)}" alt="Reported animal" style="max-width:100%;height:auto;border-radius:8px;margin-top:12px" />`
			: '<img src="cid:animal-report-image" alt="Reported animal" style="max-width:100%;height:auto;border-radius:8px;margin-top:12px" />'
		: ''

	const userEmail = attemptEmail(
		transport,
		{
			from,
			to: report.reporterEmail,
			subject: `Rescue report received (${report.id || report._id})`,
			text: `Your animal rescue report has been submitted successfully. Our rescue team has been notified and will review your request shortly. Thank you for helping animals!\n\n${text}`,
			html: `<div style="font-family:sans-serif;color:#172a24"><h2 style="color:#059669">Thank you for helping an animal!</h2><p>Your animal rescue report has been submitted successfully. Our rescue team has been notified and will review your request shortly.</p>${htmlFields}</div>`,
		},
		report.id || report._id,
		'user email',
	)
	const teamEmail = attemptEmail(
		transport,
		{
			from,
			to: teamRecipients,
			subject: `[${report.emergencyLevel || 'Medium'}] New animal rescue report (${report.id || report._id})`,
			text,
			html: `<div style="font-family:sans-serif;color:#172a24"><h2 style="color:#059669">New Rescue Alert</h2>${htmlFields}${imageHtml}</div>`,
			attachments,
		},
		report.id || report._id,
		'rescue team email',
	)

	const [user, team] = await Promise.all([userEmail, teamEmail])
	return { user, team }
}
