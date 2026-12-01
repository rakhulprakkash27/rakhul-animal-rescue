import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
	{
		name: { type: String, required: true, trim: true, maxlength: 100 },
		email: { type: String, required: true, unique: true, lowercase: true, trim: true },
		passwordHash: { type: String, required: true, select: false },
		phone: { type: String, trim: true, maxlength: 40, default: '' },
		role: { type: String, enum: ['user', 'rescue', 'admin'], default: 'user' },
	},
	{ timestamps: true },
)

export const User = mongoose.models.User || mongoose.model('User', userSchema)
