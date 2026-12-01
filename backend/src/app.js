import express from 'express'
import cors from 'cors'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import authRoutes from './routes/authRoutes.js'
import rescueRoutes from './routes/rescueRoutes.js'
import teamRoutes from './routes/teamRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import assistantRoutes from './routes/assistantRoutes.js'

const app = express()
const currentDirectory = path.dirname(fileURLToPath(import.meta.url))

app.use(cors())
app.use(express.json({ limit: '15mb' }))
app.use('/uploads', express.static(path.join(currentDirectory, '../uploads'), {
	setHeaders(response) {
		response.setHeader('X-Content-Type-Options', 'nosniff')
	},
}))
app.get('/api/health', (_request, response) => response.json({ status: 'ok' }))
app.use('/api/auth', authRoutes)
app.use('/api/rescue', rescueRoutes)
app.use('/api/teams', teamRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/assistant', assistantRoutes)
app.use((error, _request, response, _next) => {
	if (error.type === 'entity.too.large') {
		return response.status(413).json({ message: 'The submitted image is too large. Choose an image under 10 MB.' })
	}

	if (error.type === 'entity.parse.failed') {
		return response.status(400).json({ message: 'The request body must be valid JSON.' })
	}

	if (error.name === 'ValidationError' || error.name === 'CastError') {
		return response.status(400).json({ message: 'The submitted information is invalid.' })
	}

	if (error.status && error.status < 500) {
		return response.status(error.status).json({ message: error.message })
	}

	console.error('API request failed:', error.message)
	return response.status(500).json({ message: 'The server could not complete this request. Please try again.' })
})
export default app