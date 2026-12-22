import { Router } from 'express'
import { getMyTeam, getTeam, listTeams, upsertMyTeam } from '../controllers/teamController.js'
import { requireAuth } from '../middleware/authMiddleware.js'
import { requireRole } from '../middleware/roleMiddleware.js'

const router = Router()

router.get('/', listTeams)
router.get('/mine', requireAuth, requireRole('rescue', 'admin'), getMyTeam)
router.patch('/mine', requireAuth, requireRole('rescue', 'admin'), upsertMyTeam)
router.get('/:teamId', getTeam)

export default router
