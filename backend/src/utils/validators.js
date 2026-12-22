import mongoose from 'mongoose'

export const CORE_STATUSES = ['Pending', 'Accepted', 'In Progress', 'Rescued']

export const ALL_STATUSES = [
	'Pending',
	'Accepted',
	'In Progress',
	'Rescued',
	'Pending Verification',
	'Verified',
	'Team Assigned',
	'Rejected',
	// Legacy compatibility values
	'Submitted',
	'Alert Sent',
	'Rescue in Progress',
	'Completed',
]

export const ANIMAL_TYPES = ['Dog', 'Cat', 'Bird', 'Cow', 'Other']
export const ANIMAL_CONDITIONS = ['Injured', 'Critical', 'Sick', 'Trapped', 'Abandoned', 'Stray', 'Other']
export const EMERGENCY_LEVELS = ['Low', 'Medium', 'High', 'Critical']
export const ALLOWED_IMAGE_MIME_TYPES = {
	'image/jpeg': 'jpg',
	'image/png': 'png',
	'image/webp': 'webp',
}
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024

export function isValidObjectId(value) {
	return mongoose.Types.ObjectId.isValid(String(value || '')) && String(new mongoose.Types.ObjectId(String(value))) === String(value)
}

export function isValidEmail(email) {
	return typeof email === 'string' && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

export function normalizeString(value, maxLength = 500) {
	return String(value ?? '').trim().slice(0, maxLength)
}

export function validateImageSignature(buffer, mimeType) {
	if (!Buffer.isBuffer(buffer) || !buffer.length) return false
	if (mimeType === 'image/jpeg') {
		return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
	}
	if (mimeType === 'image/png') {
		return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
	}
	if (mimeType === 'image/webp') {
		return buffer.length >= 12 && buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP'
	}
	return false
}

export function parseCoordinates(input) {
	if (!input) return null
	let raw = input
	if (typeof raw === 'string') {
		try {
			raw = JSON.parse(raw)
		} catch {
			return null
		}
	}
	const lat = Number(raw.lat ?? raw.latitude)
	const lng = Number(raw.lng ?? raw.longitude)
	if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
	if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null
	return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) }
}

export function escapeRegex(value = '') {
	return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
