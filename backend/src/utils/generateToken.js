import jwt from 'jsonwebtoken'
import { jwtExpiresIn, jwtSecret } from '../config/security.js'

export function generateToken(user) {
	if (!jwtSecret) {
		const error = new Error('Authentication is not configured. Set JWT_SECRET in backend/.env.')
		error.status = 503
		throw error
	}
	return jwt.sign(
		{ sub: String(user._id || user.id), role: user.role },
		jwtSecret,
		{ expiresIn: jwtExpiresIn },
	)
}
