import mongoose from 'mongoose'

const notificationSchema = new mongoose.Schema(
	{
		request: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'RescueRequest',
			default: null,
			index: true,
		},
		recipient: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'User',
			default: null,
			index: true,
		},
		team: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'RescueTeam',
			default: null,
			index: true,
		},
		audience: {
			type: String,
			enum: ['admin', 'rescue', 'user', 'all'],
			default: 'admin',
			index: true,
		},
		type: {
			type: String,
			enum: ['new_report', 'status_update', 'team_assigned', 'verification', 'system'],
			default: 'new_report',
		},
		title: { type: String, trim: true, maxlength: 160, default: 'New rescue report' },
		message: { type: String, trim: true, maxlength: 500, default: '' },
		readAt: { type: Date, default: null },
		readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
	},
	{ timestamps: true },
)

notificationSchema.index({ createdAt: -1 })

notificationSchema.set('toJSON', {
	transform(_document, result) {
		result.id = result._id.toString()
		delete result._id
		delete result.__v
		return result
	},
})

export const Notification =
	mongoose.models.Notification || mongoose.model('Notification', notificationSchema)
