import { RescueTeam } from '../models/RescueTeam.js'
import { RescueRequest } from '../models/RescueRequest.js'
import { User } from '../models/User.js'
import { calculateDistanceKm } from '../utils/distance.js'
import { isValidObjectId, normalizeString, parseCoordinates } from '../utils/validators.js'

export async function listTeams(request, response, next) {
	try {
		const filter = {}
		if (request.query.available === 'true') filter.available = true
		if (request.query.verified === 'true') filter.verified = true

		const teams = await RescueTeam.find(filter).sort({ verified: -1, available: -1, name: 1 })
		const lat = Number(request.query.lat)
		const lng = Number(request.query.lng)
		const hasCoords = Number.isFinite(lat) && Number.isFinite(lng)

		const teamIds = teams.map((t) => t._id)
		const activeCounts = await RescueRequest.aggregate([
			{
				$match: {
					assignedTeam: { $in: teamIds },
					status: { $nin: ['Rescued', 'Completed', 'Rejected'] },
				},
			},
			{ $group: { _id: '$assignedTeam', count: { $sum: 1 } } },
		])
		const countMap = new Map(activeCounts.map((row) => [String(row._id), row.count]))

		const result = teams.map((team) => {
			const json = team.toJSON()
			json.activeCases = countMap.get(json.id) || 0
			if (hasCoords && json.coordinates) {
				json.distanceKm = calculateDistanceKm({ lat, lng }, json.coordinates)
			}
			return json
		})

		if (hasCoords) {
			result.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity))
		}

		return response.json(result)
	} catch (error) {
		return next(error)
	}
}

export async function getTeam(request, response, next) {
	try {
		const { teamId } = request.params
		const team = isValidObjectId(teamId)
			? await RescueTeam.findById(teamId)
			: await RescueTeam.findOne({ slug: teamId })
		if (!team) return response.status(404).json({ message: 'Rescue team not found.' })
		return response.json(team)
	} catch (error) {
		return next(error)
	}
}

export async function getMyTeam(request, response, next) {
	try {
		let team = null
		if (request.user.teamId) {
			team = await RescueTeam.findById(request.user.teamId)
		}
		if (!team) {
			team = await RescueTeam.findOne({
				$or: [{ owner: request.user.id }, { members: request.user.id }],
			})
		}
		if (!team) {
			return response.json({ team: null })
		}

		const [activeCases, rescuedCases, totalAssigned] = await Promise.all([
			RescueRequest.countDocuments({
				assignedTeam: team._id,
				status: { $nin: ['Rescued', 'Completed', 'Rejected'] },
			}),
			RescueRequest.countDocuments({
				assignedTeam: team._id,
				status: { $in: ['Rescued', 'Completed'] },
			}),
			RescueRequest.countDocuments({ assignedTeam: team._id }),
		])

		return response.json({
			team: {
				...team.toJSON(),
				stats: { activeCases, rescuedCases, totalAssigned },
			},
		})
	} catch (error) {
		return next(error)
	}
}

export async function upsertMyTeam(request, response, next) {
	try {
		const body = request.body || {}
		const name = normalizeString(body.name, 120)
		const area = normalizeString(body.area, 120)
		const city = normalizeString(body.city, 100)
		const address = normalizeString(body.address, 300)
		const phone = normalizeString(body.phone, 40)
		const email = normalizeString(body.email, 254).toLowerCase()
		const description = normalizeString(body.description, 1000)
		const available = typeof body.available === 'boolean' ? body.available : true
		const coordinates = parseCoordinates(body.coordinates)
		const specialties = Array.isArray(body.specialties)
			? body.specialties.map((s) => normalizeString(s, 40)).filter(Boolean).slice(0, 10)
			: undefined
		const responseRadiusKm = Number(body.responseRadiusKm)

		if (!name || !area) {
			return response.status(400).json({ message: 'Team name and service area are required.' })
		}

		let team = request.user.teamId
			? await RescueTeam.findById(request.user.teamId)
			: await RescueTeam.findOne({
				$or: [{ owner: request.user.id }, { members: request.user.id }],
			})

		if (team) {
			team.name = name
			team.area = area
			team.city = city
			team.address = address
			team.phone = phone
			team.email = email
			team.description = description
			team.available = available
			if (specialties) team.specialties = specialties
			if (coordinates) team.coordinates = coordinates
			if (Number.isFinite(responseRadiusKm) && responseRadiusKm >= 1 && responseRadiusKm <= 200) {
				team.responseRadiusKm = responseRadiusKm
			}
			await team.save()
		} else {
			const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'rescue-team'
			const existingSlug = await RescueTeam.findOne({ slug: slugBase })
			const slug = existingSlug ? `${slugBase}-${request.user.id.slice(-5)}` : slugBase

			team = await RescueTeam.create({
				name,
				slug,
				area,
				city,
				address,
				phone,
				email: email || request.user.email,
				description,
				specialties: specialties?.length ? specialties : ['Dog', 'Cat'],
				coordinates: coordinates || { lat: null, lng: null },
				available,
				verified: request.user.role === 'admin',
				owner: request.user.id,
				members: [request.user.id],
				responseRadiusKm: Number.isFinite(responseRadiusKm) ? responseRadiusKm : 15,
			})

			await User.findByIdAndUpdate(request.user.id, { $set: { team: team._id } })
		}

		return response.json({ team: team.toJSON() })
	} catch (error) {
		return next(error)
	}
}
