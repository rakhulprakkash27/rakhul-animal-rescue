import mongoose from 'mongoose'

const rescueRequestSchema = new mongoose.Schema(
	{
		owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
		reporterName: { type: String, required: true, trim: true, maxlength: 100 },
		reporterEmail: { type: String, required: true, lowercase: true, trim: true },
		phone: { type: String, required: true, trim: true, maxlength: 40 },
		animalType: { type: String, required: true, trim: true, maxlength: 60 },
		animalCondition: { type: String, trim: true, maxlength: 60, default: '' },
		emergencyLevel: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
		imagePath: { type: String, default: '' },
		imageHash: { type: String, default: '', index: true },
		location: { type: String, required: true, trim: true, maxlength: 500 },
		description: { type: String, trim: true, maxlength: 2000, default: '' },
		preferredTeamId: { type: String, trim: true, default: '' },
		preferredTeamName: { type: String, trim: true, default: '' },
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
		timeline: [{
			step: { type: String, required: true },
			at: { type: Date, default: Date.now },
			note: { type: String, trim: true, maxlength: 500, default: '' },
		}],
		status: {
			type: String,
			enum: ['Submitted', 'Pending Verification', 'Verified', 'Alert Sent', 'Team Assigned', 'Accepted', 'Rescue in Progress', 'Rescued', 'Completed', 'Rejected'],
			default: 'Submitted',
			index: true,
		},
		assignedTeamName: { type: String, default: '' },
		idempotencyKey: { type: String, required: true, unique: true },
	},
	{ timestamps: true },
)

rescueRequestSchema.set('toJSON', {
	transform(_document, result) {
		result.id = result._id.toString()
		delete result._id
		delete result.__v
		delete result.idempotencyKey
		delete result.owner
		return result
	},
})

export const RescueRequest =
	mongoose.models.RescueRequest || mongoose.model('RescueRequest', rescueRequestSchema)
