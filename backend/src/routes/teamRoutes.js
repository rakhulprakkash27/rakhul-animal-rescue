import { Router } from 'express'
import { listTeams } from '../controllers/teamController.js'

const router = Router()
router.get('/', listTeams)
export default router