import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { isCloudinaryConfigured } from './config/cloudinary.js'
import { connectDatabase, getDatabaseStatus } from './config/db.js'
import { isOriginAllowed } from './config/security.js'
import authRoutes from './routes/authRoutes.js'
import rescueRoutes from './routes/rescueRoutes.js'
import teamRoutes from './routes/teamRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import assistantRoutes from './routes/assistantRoutes.js'
import { getPublicStats } from './controllers/rescueController.js'

const app = express()
const currentDirectory = path.dirname(fileURLToPath(import.meta.url))

app.set('trust proxy', 1)

app.use(
	helmet({
		crossOriginResourcePolicy: { policy: 'cross-origin' },
		contentSecurityPolicy: false,
	}),
)

app.use(
	cors({
		origin(origin, callback) {
			if (isOriginAllowed(origin)) return callback(null, true)
			const error = new Error(`Origin ${origin} is not allowed by CORS policy.`)
			error.status = 403
			return callback(error)
		},
		credentials: true,
		methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
		allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
	}),
)

const apiLimiter = rateLimit({
	windowMs: 15 * 60 * 1000,
	limit: 300,
	standardHeaders: 'draft-8',
	legacyHeaders: false,
	message: { message: 'Too many requests. Please slow down and try again shortly.' },
})

const authLimiter = rateLimit({
	windowMs: 15 * 60 * 1000,
	limit: 40,
	standardHeaders: 'draft-8',
	legacyHeaders: false,
	message: { message: 'Too many authentication attempts. Please try again in a few minutes.' },
})

app.use(express.json({ limit: '15mb' }))
app.use(express.urlencoded({ extended: true, limit: '2mb' }))

app.use(
	'/uploads',
	express.static(path.join(currentDirectory, '../uploads'), {
		setHeaders(response) {
			response.setHeader('X-Content-Type-Options', 'nosniff')
		},
	}),
)

app.get('/api/health', async (_request, response) => {
	let db = getDatabaseStatus()
	if (!db.connected && process.env.MONGO_URI) {
		try {
			db = await connectDatabase()
		} catch (error) {
			return response.status(503).json({
				status: 'degraded',
				database: { ...getDatabaseStatus(), error: error.message },
				cloudinary: isCloudinaryConfigured(),
				timestamp: new Date().toISOString(),
			})
		}
	}
	return response.json({
		status: db.connected ? 'ok' : 'degraded',
		database: db,
		cloudinary: isCloudinaryConfigured(),
		timestamp: new Date().toISOString(),
	})
})

// Ensure MongoDB is connected on every API call (required for serverless cold starts)
app.use('/api', async (request, response, next) => {
	if (request.path === '/health' || request.path.startsWith('/assistant')) {
		return next()
	}
	try {
		await connectDatabase()
		return next()
	} catch (error) {
		console.error('Database connection failed:', error.message)
		return response.status(503).json({
			message: error.message || 'Database service is temporarily unavailable. Please try again shortly.',
		})
	}
})

app.get('/api/stats', getPublicStats)

app.use('/api/auth', authLimiter, authRoutes)
app.use('/api', apiLimiter)
app.use('/api/rescue', rescueRoutes)
app.use('/api/teams', teamRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/assistant', assistantRoutes)

// Unknown API routes
app.use('/api', (_request, response) => {
	response.status(404).json({ message: 'API endpoint not found.' })
})

app.use((error, _request, response, _next) => {
	if (error.type === 'entity.too.large') {
		return response.status(413).json({ message: 'The submitted image is too large. Choose an image under 10 MB.' })
	}

	if (error.type === 'entity.parse.failed') {
		return response.status(400).json({ message: 'The request body must be valid JSON.' })
	}

	if (error.name === 'ValidationError' || error.name === 'CastError') {
		return response.status(400).json({ message: error.message || 'The submitted information is invalid.' })
	}

	if (error.status && error.status < 500) {
		return response.status(error.status).json({ message: error.message })
	}

	console.error('API request failed:', error.message)
	return response.status(500).json({ message: 'The server could not complete this request. Please try again.' })
})

export default app
