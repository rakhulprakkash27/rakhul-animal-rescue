import mongoose from 'mongoose'

const notificationSchema = new mongoose.Schema(
	{
		request: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'RescueRequest',
			required: true,
			unique: true,
		},
		readAt: { type: Date, default: null },
	},
	{ timestamps: true },
)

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
