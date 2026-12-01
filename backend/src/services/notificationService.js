import nodemailer from 'nodemailer'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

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
	return [
		['Report ID', report.id || report._id],
		['Animal type', report.animalType],
		['Location', report.location],
		['Condition', report.description || 'No description provided'],
		['Preferred team', report.preferredTeamName || 'Nearest available team'],
		['Reporter', report.reporterName],
		['Contact', `${report.phone} · ${report.reporterEmail}`],
		['Submitted', new Date(report.createdAt).toLocaleString('en-US', { timeZone: 'UTC' }) + ' UTC'],
	]
}

function imageAttachment(report) {
	if (!report.imagePath) return []
	const imageName = path.basename(report.imagePath)
	return [{
		filename: imageName,
		path: path.join(uploadsDirectory, imageName),
		cid: 'animal-report-image',
		contentDisposition: 'inline',
	}]
}

async function attemptEmail(transport, options, reportId, recipientType) {
	if (!transport || !options.to) return 'not_configured'

	try {
		await transport.sendMail(options)
		return 'sent'
	} catch (error) {
		console.error(`Unable to send ${recipientType} rescue notification for report ${reportId}:`, error.message)
		return 'failed'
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
	const imageHtml = attachments.length ? '<img src="cid:animal-report-image" alt="Reported animal" style="max-width:100%;height:auto" />' : ''

	const userEmail = attemptEmail(
		transport,
		{
			from,
			to: report.reporterEmail,
			subject: `Rescue report received (${report.id || report._id})`,
			text: `Your animal rescue report has been submitted successfully. Our rescue team has been notified and will review your request shortly. Thank you for helping animals!\n\n${text}`,
			html: `<p>Your animal rescue report has been submitted successfully. Our rescue team has been notified and will review your request shortly. Thank you for helping animals!</p>${htmlFields}`,
		},
		report.id || report._id,
		'user email',
	)
	const teamEmail = attemptEmail(
		transport,
		{
			from,
			to: teamRecipients,
			subject: `New animal rescue report (${report.id || report._id})`,
			text,
			html: `${htmlFields}${imageHtml}`,
			attachments,
		},
		report.id || report._id,
		'rescue team email',
	)

	const [user, team] = await Promise.all([userEmail, teamEmail])
	return { user, team }
}
