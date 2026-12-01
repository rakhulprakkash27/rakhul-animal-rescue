import { Router } from 'express'
import {
	getAdminDashboard,
	listNotifications,
	markNotificationRead,
	listVerificationReports,
	approveVerification,
	rejectVerification,
	requestVerificationInfo,
} from '../controllers/adminController.js'
import { requireAuth } from '../middleware/authMiddleware.js'
import { requireRole } from '../middleware/roleMiddleware.js'

const router = Router()
router.use(requireAuth, requireRole('admin'))
router.get('/dashboard', getAdminDashboard)
router.get('/verification', listVerificationReports)
router.patch('/verification/:requestId/approve', approveVerification)
router.patch('/verification/:requestId/reject', rejectVerification)
router.patch('/verification/:requestId/request-info', requestVerificationInfo)
router.get('/notifications', listNotifications)
router.patch('/notifications/:notificationId/read', markNotificationRead)
export default router
