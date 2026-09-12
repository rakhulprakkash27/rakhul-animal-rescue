export function findMatchingTeams({ preferredTeamId, availableTeams = [] } = {}) {
	const preferredTeam = availableTeams.find((team) => String(team.id) === String(preferredTeamId))
	const otherTeams = availableTeams.filter((team) => String(team.id) !== String(preferredTeamId))

	return preferredTeam ? [preferredTeam, ...otherTeams] : otherTeams
}