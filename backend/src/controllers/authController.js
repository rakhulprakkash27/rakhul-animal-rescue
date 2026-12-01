import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { jwtSecret } from '../config/security.js'
import { User } from '../models/User.js'

function createToken(user) {
	if (!jwtSecret) {
		const error = new Error('Authentication is not configured. Set JWT_SECRET in backend/.env.')
		error.status = 503
		throw error
	}

	return jwt.sign({ sub: user.id, role: user.role }, jwtSecret, { expiresIn: '1d' })
}

function userResponse(user) {
	return {
		token: createToken(user),
		user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role },
	}
}

export async function register(request, response, next) {
	try {
		const body = request.body || {}
		const name = String(body.name || '').trim()
		const email = String(body.email || '').trim().toLowerCase()
		const password = String(body.password || '')
		const phone = String(body.phone || '').trim()

		if (!name || name.length > 100 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
			return response.status(400).json({ message: 'Enter a valid name and email address.' })
		}
		if (password.length < 8 || password.length > 128) {
			return response.status(400).json({ message: 'Password must be between 8 and 128 characters.' })
		}
		if (!jwtSecret) {
			return response.status(503).json({ message: 'Authentication is not configured. Set JWT_SECRET in backend/.env.' })
		}

		const passwordHash = await bcrypt.hash(password, 12)
		const user = await User.create({ name, email, passwordHash, phone })
		return response.status(201).json(userResponse(user))
	} catch (error) {
		if (error.code === 11000) {
			return response.status(409).json({ message: 'An account with this email already exists.' })
		}
		return next(error)
	}
}

export async function login(request, response, next) {
	try {
		const body = request.body || {}
		const email = String(body.email || '').trim().toLowerCase()
		const password = String(body.password || '')
		const user = await User.findOne({ email }).select('+passwordHash')

		if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
			return response.status(401).json({ message: 'Email or password is incorrect.' })
		}

		return response.json(userResponse(user))
	} catch (error) {
		return next(error)
	}
}
