import mongoose from 'mongoose'
import { ALL_STATUSES, ANIMAL_CONDITIONS, EMERGENCY_LEVELS } from '../utils/validators.js'

const rescueRequestSchema = new mongoose.Schema(
	{
		owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
		reporterName: { type: String, required: true, trim: true, maxlength: 100 },
		reporterEmail: { type: String, required: true, lowercase: true, trim: true },
		phone: { type: String, required: true, trim: true, maxlength: 40 },
		animalType: { type: String, required: true, trim: true, maxlength: 60 },
		animalCondition: { type: String, trim: true, maxlength: 60, default: 'Injured', enum: [...ANIMAL_CONDITIONS, ''] },
		emergencyLevel: { type: String, enum: EMERGENCY_LEVELS, default: 'Medium', index: true },
		imagePath: { type: String, default: '' },
		imagePublicId: { type: String, default: '' },
		imageStorage: { type: String, enum: ['', 'cloudinary', 'local'], default: '' },
		imageHash: { type: String, default: '', index: true },
		location: { type: String, required: true, trim: true, maxlength: 500 },
		coordinates: {
			lat: { type: Number, min: -90, max: 90, default: null },
			lng: { type: Number, min: -180, max: 180, default: null },
		},
		description: { type: String, trim: true, maxlength: 2000, default: '' },
		preferredTeamId: { type: String, trim: true, default: '' },
		preferredTeamName: { type: String, trim: true, default: '' },
		assignedTeam: { type: mongoose.Schema.Types.ObjectId, ref: 'RescueTeam', default: null, index: true },
		assignedTeamName: { type: String, trim: true, default: '' },
		verificationStatus: {
			type: String,
			enum: ['Verified', 'Pending Verification', 'Suspicious Image', 'Rejected', 'Information Required'],
			default: 'Verified',
			index: true,
		},
		verificationReason: { type: String, trim: true, maxlength: 500, default: '' },
		duplicateMatchId: { type: mongoose.Schema.Types.ObjectId, ref: 'RescueRequest', default: null },
		duplicateSimilarity: { type: Number, min: 0, max: 100, default: null },
		adminDecision: {
			adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
			decision: { type: String, enum: ['', 'Approved', 'Rejected', 'Information Required'], default: '' },
			reason: { type: String, trim: true, maxlength: 500, default: '' },
			decidedAt: { type: Date, default: null },
		},
		timeline: [
			{
				step: { type: String, required: true },
				at: { type: Date, default: Date.now },
				note: { type: String, trim: true, maxlength: 500, default: '' },
				byName: { type: String, trim: true, maxlength: 100, default: '' },
				byRole: { type: String, trim: true, maxlength: 30, default: '' },
			},
		],
		status: {
			type: String,
			enum: ALL_STATUSES,
			default: 'Pending',
			index: true,
		},
		idempotencyKey: { type: String, required: true, unique: true },
	},
	{ timestamps: true },
)

rescueRequestSchema.index({ createdAt: -1 })
rescueRequestSchema.index({ status: 1, emergencyLevel: 1 })

rescueRequestSchema.set('toJSON', {
	transform(_document, result) {
		result.id = result._id.toString()
		result.ownerId = result.owner ? result.owner.toString() : null
		result.assignedTeamId = result.assignedTeam
			? (typeof result.assignedTeam === 'object' && result.assignedTeam._id
				? result.assignedTeam._id.toString()
				: result.assignedTeam.toString())
			: null
		if (!result.coordinates || result.coordinates.lat === null || result.coordinates.lng === null) {
			result.coordinates = null
		}
		delete result._id
		delete result.__v
		delete result.idempotencyKey
		delete result.owner
		return result
	},
})

export const RescueRequest =
	mongoose.models.RescueRequest || mongoose.model('RescueRequest', rescueRequestSchema)
