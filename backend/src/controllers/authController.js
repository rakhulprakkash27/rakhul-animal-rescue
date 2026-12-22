import bcrypt from 'bcryptjs'
import { jwtSecret } from '../config/security.js'
import { RescueTeam } from '../models/RescueTeam.js'
import { User } from '../models/User.js'
import { generateToken } from '../utils/generateToken.js'
import { isValidEmail, normalizeString } from '../utils/validators.js'

function formatUser(user) {
	return {
		id: user.id,
		name: user.name,
		email: user.email,
		phone: user.phone || '',
		role: user.role,
		teamId: user.team ? (typeof user.team === 'object' ? user.team._id?.toString() || user.team.id : user.team.toString()) : null,
		createdAt: user.createdAt,
	}
}

function userResponse(user) {
	return {
		token: generateToken(user),
		user: formatUser(user),
	}
}

export async function register(request, response, next) {
	try {
		const body = request.body || {}
		const name = normalizeString(body.name, 100)
		const email = normalizeString(body.email, 254).toLowerCase()
		const password = String(body.password || '')
		const phone = normalizeString(body.phone, 40)
		const requestedRole = body.accountType === 'rescue' || body.role === 'rescue' ? 'rescue' : 'user'

		if (!name || !isValidEmail(email)) {
			return response.status(400).json({ message: 'Enter a valid name and email address.' })
		}
		if (password.length < 8 || password.length > 128) {
			return response.status(400).json({ message: 'Password must be between 8 and 128 characters.' })
		}
		if (!jwtSecret) {
			return response.status(503).json({ message: 'Authentication is not configured. Set JWT_SECRET in backend/.env.' })
		}

		// Validate rescue team fields when registering as a rescue team partner
		let teamName = ''
		let teamArea = ''
		let teamCity = ''
		let teamDescription = ''
		if (requestedRole === 'rescue') {
			teamName = normalizeString(body.teamName, 120)
			teamArea = normalizeString(body.teamArea, 120)
			teamCity = normalizeString(body.teamCity, 100)
			teamDescription = normalizeString(body.teamDescription, 1000)
			if (!teamName || !teamArea) {
				return response.status(400).json({ message: 'Enter your rescue team name and service area.' })
			}
		}

		const existingUser = await User.findOne({ email })
		if (existingUser) {
			return response.status(409).json({ message: 'An account with this email already exists.' })
		}

		const passwordHash = await bcrypt.hash(password, 12)
		const user = await User.create({
			name,
			email,
			passwordHash,
			phone,
			role: requestedRole,
		})

		if (requestedRole === 'rescue') {
			const slugBase = teamName
				.toLowerCase()
				.replace(/[^a-z0-9]+/g, '-')
				.replace(/^-|-$/g, '') || 'rescue-team'
			const existingSlug = await RescueTeam.findOne({ slug: slugBase })
			const slug = existingSlug ? `${slugBase}-${user.id.slice(-5)}` : slugBase

			const team = await RescueTeam.create({
				name: teamName,
				slug,
				area: teamArea,
				city: teamCity,
				phone,
				email,
				description: teamDescription,
				available: true,
				verified: false, // Admins can verify newly self-registered rescue teams
				owner: user._id,
				members: [user._id],
			})

			user.team = team._id
			await user.save()
		}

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
		const email = normalizeString(body.email, 254).toLowerCase()
		const password = String(body.password || '')

		if (!isValidEmail(email) || !password) {
			return response.status(400).json({ message: 'Enter both your email address and password.' })
		}

		const user = await User.findOne({ email }).select('+passwordHash')
		if (!user || user.isActive === false || !(await bcrypt.compare(password, user.passwordHash))) {
			return response.status(401).json({ message: 'Email or password is incorrect.' })
		}

		return response.json(userResponse(user))
	} catch (error) {
		return next(error)
	}
}

export async function getMe(request, response, next) {
	try {
		const user = await User.findById(request.user.id).populate('team', 'name area city available verified')
		if (!user) return response.status(404).json({ message: 'User not found.' })
		return response.json({
			user: {
				...formatUser(user),
				team: user.team
					? {
						id: user.team.id,
						name: user.team.name,
						area: user.team.area,
						city: user.team.city,
						available: user.team.available,
						verified: user.team.verified,
					}
					: null,
			},
		})
	} catch (error) {
		return next(error)
	}
}

export async function updateProfile(request, response, next) {
	try {
		const name = normalizeString(request.body?.name, 100)
		const phone = normalizeString(request.body?.phone, 40)
		if (!name) return response.status(400).json({ message: 'Name is required.' })

		const user = await User.findByIdAndUpdate(
			request.user.id,
			{ $set: { name, phone } },
			{ new: true, runValidators: true },
		)
		if (!user) return response.status(404).json({ message: 'User not found.' })
		return response.json({ user: formatUser(user) })
	} catch (error) {
		return next(error)
	}
}
