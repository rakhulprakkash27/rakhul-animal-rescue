import { api } from './api.js'

export const rescueService = {
	getMyDashboard: () => api.get('/rescue/dashboard/mine'),
	listRequests: () => api.get('/rescue/requests'),
	listMyRequests: () => api.get('/rescue/requests/mine'),
	getRequest: (requestId) => api.get(`/rescue/requests/${requestId}`),
	listTeams: () => api.get('/teams'),
	createRequest: (request, idempotencyKey) => api.post('/rescue/requests', request, {
		headers: { 'Idempotency-Key': idempotencyKey },
	}),
	updateStatus: (requestId, status) => api.patch(`/rescue/requests/${requestId}/status`, { status }),
	listNotifications: () => api.get('/admin/notifications'),
	markNotificationRead: (notificationId) => api.patch(`/admin/notifications/${notificationId}/read`),
	getAdminDashboard: () => api.get('/admin/dashboard'),
	listVerificationReports: () => api.get('/admin/verification'),
approveVerification: (requestId, reason) => api.patch(`/admin/verification/${requestId}/approve`, { reason }),
rejectVerification: (requestId, reason) => api.patch(`/admin/verification/${requestId}/reject`, { reason }),
requestVerificationInfo: (requestId, message) => api.patch(`/admin/verification/${requestId}/request-info`, { message }),
}