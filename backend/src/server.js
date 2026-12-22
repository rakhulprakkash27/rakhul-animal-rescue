import 'dotenv/config'
import http from 'node:http'
import { Server as SocketIOServer } from 'socket.io'
import app from './app.js'
import { connectDatabase } from './config/db.js'
import { isOriginAllowed } from './config/security.js'
import { initializeSocket } from './socket/socket.js'

const port = Number(process.env.PORT) || 5000
const host = '0.0.0.0'

const httpServer = http.createServer(app)
const io = new SocketIOServer(httpServer, {
	cors: {
		origin(origin, callback) {
			if (isOriginAllowed(origin)) return callback(null, true)
			return callback(new Error('Origin not allowed by Socket.IO CORS'))
		},
		credentials: true,
		methods: ['GET', 'POST'],
	},
})

initializeSocket(io)

try {
	await connectDatabase()
	httpServer.listen(port, host, () => {
		console.log(`API & Socket.IO server listening on http://localhost:${port}`)
	})
} catch (error) {
	console.error('Unable to start API:', error.message)
	process.exitCode = 1
}

function shutdown(signal) {
	console.log(`Received ${signal}, shutting down gracefully...`)
	io.close()
	httpServer.close(() => {
		process.exit(0)
	})
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
