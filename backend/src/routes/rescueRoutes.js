import { Router } from 'express'
import {
	acceptRescueRequest,
	assignTeamToRequest,
	createRescueRequest,
	getMyDashboard,
	getPublicStats,
	getRescueRequest,
	listMyNotifications,
	listMyRescueRequests,
	listRescueRequests,
	markAllNotificationsRead,
	markMyNotificationRead,
	updateRescueStatus,
} from '../controllers/rescueController.js'
import { requireAuth } from '../middleware/authMiddleware.js'
import { requireRole } from '../middleware/roleMiddleware.js'
import { uploadMiddleware } from '../middleware/uploadMiddleware.js'

const router = Router()

router.get('/stats', getPublicStats)
router.get('/dashboard/mine', requireAuth, getMyDashboard)
router.get('/notifications/mine', requireAuth, listMyNotifications)
router.patch('/notifications/read-all', requireAuth, markAllNotificationsRead)
router.patch('/notifications/:notificationId/read', requireAuth, markMyNotificationRead)
router.get('/requests/mine', requireAuth, listMyRescueRequests)
router.get('/requests', requireAuth, requireRole('admin', 'rescue'), listRescueRequests)
router.post('/requests', requireAuth, uploadMiddleware, createRescueRequest)
router.get('/requests/:requestId', requireAuth, getRescueRequest)
router.patch('/requests/:requestId/status', requireAuth, requireRole('admin', 'rescue'), updateRescueStatus)
router.post('/requests/:requestId/assign', requireAuth, requireRole('admin'), assignTeamToRequest)
router.post('/requests/:requestId/accept', requireAuth, requireRole('admin', 'rescue'), acceptRescueRequest)

export default router
