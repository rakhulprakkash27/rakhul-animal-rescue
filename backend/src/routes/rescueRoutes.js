import { Router } from 'express'
import {
	acceptRescueRequest,
	createRescueRequest,
	getRescueRequest,
	getMyDashboard,
	listMyRescueRequests,
	listRescueRequests,
	updateRescueStatus,
} from '../controllers/rescueController.js'
import { requireAuth } from '../middleware/authMiddleware.js'
import { requireRole } from '../middleware/roleMiddleware.js'

const router = Router()
router.get('/dashboard/mine', requireAuth, getMyDashboard)
router.get('/requests/mine', requireAuth, listMyRescueRequests)
router.get('/requests', requireAuth, requireRole('admin', 'rescue'), listRescueRequests)
router.post('/requests', requireAuth, createRescueRequest)
router.get('/requests/:requestId', requireAuth, getRescueRequest)
router.patch('/requests/:requestId/status', requireAuth, requireRole('admin', 'rescue'), updateRescueStatus)
router.post('/requests/:requestId/accept', requireAuth, requireRole('admin', 'rescue'), acceptRescueRequest)
export default router
