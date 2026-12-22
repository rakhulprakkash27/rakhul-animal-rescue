import { api } from './api.js'

export const rescueService = {
	// Public
	getPublicStats: () => api.get('/stats'),
	listTeams: (params) => api.get('/teams', { params }),
	getTeam: (teamId) => api.get(`/teams/${teamId}`),

	// User
	getMyDashboard: () => api.get('/rescue/dashboard/mine'),
	listMyRequests: (params) => api.get('/rescue/requests/mine', { params }),
	getRequest: (requestId) => api.get(`/rescue/requests/${requestId}`),
	createRequest: (payload, idempotencyKey) => {
		const headers = { 'Idempotency-Key': idempotencyKey }
		if (payload instanceof FormData) {
			return api.post('/rescue/requests', payload, { headers })
		}
		return api.post('/rescue/requests', payload, { headers })
	},
	listMyNotifications: () => api.get('/rescue/notifications/mine'),
	markMyNotificationRead: (notificationId) => api.patch(`/rescue/notifications/${notificationId}/read`),
	markAllNotificationsRead: () => api.patch('/rescue/notifications/read-all'),

	// Rescue team / Admin shared
	listRequests: (params) => api.get('/rescue/requests', { params }),
	updateStatus: (requestId, payload) =>
		api.patch(`/rescue/requests/${requestId}/status`, typeof payload === 'string' ? { status: payload } : payload),
	acceptRequest: (requestId, teamId) => api.post(`/rescue/requests/${requestId}/accept`, { teamId }),
	assignTeam: (requestId, teamId, note) => api.post(`/rescue/requests/${requestId}/assign`, { teamId, note }),
	getMyTeam: () => api.get('/teams/mine'),
	updateMyTeam: (payload) => api.patch('/teams/mine', payload),

	// Admin
	getAdminDashboard: () => api.get('/admin/dashboard'),
	listNotifications: () => api.get('/admin/notifications'),
	markNotificationRead: (notificationId) => api.patch(`/admin/notifications/${notificationId}/read`),
	listVerificationReports: () => api.get('/admin/verification'),
	approveVerification: (requestId, reason) => api.patch(`/admin/verification/${requestId}/approve`, { reason }),
	rejectVerification: (requestId, reason) => api.patch(`/admin/verification/${requestId}/reject`, { reason }),
	requestVerificationInfo: (requestId, message) => api.patch(`/admin/verification/${requestId}/request-info`, { message }),
	listUsers: (params) => api.get('/admin/users', { params }),
	updateUserRole: (userId, payload) => api.patch(`/admin/users/${userId}/role`, payload),
	deleteUser: (userId) => api.delete(`/admin/users/${userId}`),
	listAdminTeams: () => api.get('/admin/teams'),
	createTeam: (payload) => api.post('/admin/teams', payload),
	updateTeam: (teamId, payload) => api.patch(`/admin/teams/${teamId}`, payload),
	deleteTeam: (teamId) => api.delete(`/admin/teams/${teamId}`),
}
