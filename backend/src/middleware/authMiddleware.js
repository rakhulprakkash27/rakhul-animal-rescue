import jwt from 'jsonwebtoken'
import { jwtSecret } from '../config/security.js'
import { User } from '../models/User.js'

export async function requireAuth(request, response, next) {
	const authorization = request.get('authorization') || ''
	const [scheme, token] = authorization.split(' ')

	if (scheme !== 'Bearer' || !token) {
		return response.status(401).json({ message: 'Please sign in to continue.' })
	}

	if (!jwtSecret) {
		return response.status(503).json({ message: 'Authentication is not configured on this server.' })
	}

	try {
		const payload = jwt.verify(token, jwtSecret)
		if (!payload.sub) {
			return response.status(401).json({ message: 'Your session is invalid. Please sign in again.' })
		}
		const user = await User.findById(payload.sub)
		if (!user || user.isActive === false) {
			return response.status(401).json({ message: 'Your account is no longer available.' })
		}
		request.user = {
			id: user.id,
			name: user.name,
			email: user.email,
			phone: user.phone,
			role: user.role,
			teamId: user.team ? user.team.toString() : null,
		}
		return next()
	} catch (error) {
		if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
			return response.status(401).json({ message: 'Your session has expired. Please sign in again.' })
		}
		return next(error)
	}
}
