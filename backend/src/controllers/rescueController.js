import { findMatchingTeams } from '../services/matchingService.js'
import { sendNotification } from '../services/notificationService.js'
import { rescueTeams } from './teamController.js'

export function listRescueRequests(_request, response) {
	response.json([])
}

export function createRescueRequest(request, response) {
	const availableTeams = rescueTeams.filter((team) => team.available)
	const matchingTeams = findMatchingTeams({
		preferredTeamId: request.body.preferredTeamId,
		availableTeams,
	})
	const rescueRequest = {
		id: `request-${Date.now()}`,
		...request.body,
		assignedTeamId: matchingTeams[0]?.id || null,
		assignedTeamName: matchingTeams[0]?.name || null,
		status: matchingTeams.length ? 'notified' : 'pending',
	}

	if (matchingTeams[0]) {
		rescueRequest.notification = sendNotification(matchingTeams[0], rescueRequest)
	}

	response.status(201).json(rescueRequest)
}