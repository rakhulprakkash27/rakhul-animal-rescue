import express from 'express'
import cors from 'cors'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import authRoutes from './routes/authRoutes.js'
import rescueRoutes from './routes/rescueRoutes.js'
import teamRoutes from './routes/teamRoutes.js'
import adminRoutes from './routes/adminRoutes.js'

const app = express()
const currentDirectory = path.dirname(fileURLToPath(import.meta.url))

app.use(cors())
app.use(express.json())
app.use('/uploads', express.static(path.join(currentDirectory, '../uploads')))
app.get('/api/health', (_request, response) => response.json({ status: 'ok' }))
app.use('/api/auth', authRoutes)
app.use('/api/rescue', rescueRoutes)
app.use('/api/teams', teamRoutes)
app.use('/api/admin', adminRoutes)
export default app