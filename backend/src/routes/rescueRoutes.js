import { Router } from 'express'
import { createRescueRequest, listRescueRequests } from '../controllers/rescueController.js'

const router = Router()
router.get('/requests', listRescueRequests)
router.post('/requests', createRescueRequest)
export default router