import mongoose from 'mongoose'

const rescueTeamSchema = new mongoose.Schema(
	{
		name: { type: String, required: true, trim: true, maxlength: 120 },
		slug: { type: String, unique: true, lowercase: true, trim: true },
		area: { type: String, required: true, trim: true, maxlength: 120 },
		city: { type: String, trim: true, maxlength: 100, default: '' },
		address: { type: String, trim: true, maxlength: 300, default: '' },
		phone: { type: String, trim: true, maxlength: 40, default: '' },
		email: { type: String, lowercase: true, trim: true, default: '' },
		description: { type: String, trim: true, maxlength: 1000, default: '' },
		specialties: {
			type: [String],
			default: ['Dog', 'Cat'],
		},
		coordinates: {
			lat: { type: Number, min: -90, max: 90, default: null },
			lng: { type: Number, min: -180, max: 180, default: null },
		},
		available: { type: Boolean, default: true, index: true },
		verified: { type: Boolean, default: true, index: true },
		owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
		members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
		responseRadiusKm: { type: Number, min: 1, max: 200, default: 15 },
	},
	{ timestamps: true },
)

rescueTeamSchema.pre('validate', function generateSlug(next) {
	if (!this.slug && this.name) {
		this.slug = this.name
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '')
	}
	next()
})

rescueTeamSchema.set('toJSON', {
	transform(_document, result) {
		result.id = result._id.toString()
		delete result._id
		delete result.__v
		if (!result.coordinates || result.coordinates.lat === null || result.coordinates.lng === null) {
			result.coordinates = null
		}
		return result
	},
})

export const RescueTeam =
	mongoose.models.RescueTeam || mongoose.model('RescueTeam', rescueTeamSchema)
