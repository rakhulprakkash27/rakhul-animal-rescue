export function sendNotification(team, request) {
	return {
		teamId: team.id,
		requestId: request.id,
		message: `New rescue request near ${request.location}`,
	}
}