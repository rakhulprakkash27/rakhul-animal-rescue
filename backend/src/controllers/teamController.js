const rescueTeams = [
	{ id: 'blue-cross', name: 'Blue Cross Rescue', area: 'Andheri West', available: true },
	{ id: 'pawsitive-care', name: 'Pawsitive Care', area: 'Bandra', available: true },
	{ id: 'street-paws', name: 'Street Paws India', area: 'Dadar', available: true },
]

export function listTeams(_request, response) {
	response.json(rescueTeams)
}

export { rescueTeams }