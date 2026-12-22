import { Router } from 'express'
import {
	approveVerification,
	createTeam,
	deleteTeam,
	deleteUser,
	getAdminDashboard,
	listAllTeams,
	listNotifications,
	listUsers,
	listVerificationReports,
	markNotificationRead,
	rejectVerification,
	requestVerificationInfo,
	updateTeam,
	updateUserRole,
} from '../controllers/adminController.js'
import { assignTeamToRequest } from '../controllers/rescueController.js'
import { requireAuth } from '../middleware/authMiddleware.js'
import { requireRole } from '../middleware/roleMiddleware.js'

const router = Router()

router.use(requireAuth, requireRole('admin'))
router.get('/dashboard', getAdminDashboard)

// Verification
router.get('/verification', listVerificationReports)
router.patch('/verification/:requestId/approve', approveVerification)
router.patch('/verification/:requestId/reject', rejectVerification)
router.patch('/verification/:requestId/request-info', requestVerificationInfo)

// Notifications
router.get('/notifications', listNotifications)
router.patch('/notifications/:notificationId/read', markNotificationRead)

// Assignment
router.patch('/requests/:requestId/assign', assignTeamToRequest)

// Users
router.get('/users', listUsers)
router.patch('/users/:userId/role', updateUserRole)
router.delete('/users/:userId', deleteUser)

// Teams
router.get('/teams', listAllTeams)
router.post('/teams', createTeam)
router.patch('/teams/:teamId', updateTeam)
router.delete('/teams/:teamId', deleteTeam)

export default router
