import { api } from './api.js'

export const rescueService = {
	listRequests: () => api.get('/rescue/requests'),
	listTeams: () => api.get('/teams'),
	createRequest: (request) => api.post('/rescue/requests', request),
}