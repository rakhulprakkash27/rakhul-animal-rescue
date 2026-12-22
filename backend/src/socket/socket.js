import jwt from 'jsonwebtoken'
import { jwtSecret } from '../config/security.js'
import { User } from '../models/User.js'

let ioInstance = null

export function initializeSocket(io) {
	ioInstance = io

	io.use(async (socket, next) => {
		try {
			const token = socket.handshake.auth?.token || ''
			if (!token || !jwtSecret) {
				socket.user = null
				return next()
			}
			const payload = jwt.verify(token, jwtSecret)
			if (!payload.sub) {
				socket.user = null
				return next()
			}
			const user = await User.findById(payload.sub)
			if (user && user.isActive !== false) {
				socket.user = {
					id: user.id,
					role: user.role,
					teamId: user.team ? user.team.toString() : null,
				}
			}
			return next()
		} catch {
			socket.user = null
			return next()
		}
	})

	io.on('connection', (socket) => {
		if (socket.user) {
			socket.join(`user:${socket.user.id}`)
			if (socket.user.role === 'admin') {
				socket.join('role:admin')
				socket.join('role:rescue')
			} else if (socket.user.role === 'rescue') {
				socket.join('role:rescue')
				if (socket.user.teamId) {
					socket.join(`team:${socket.user.teamId}`)
				}
			}
		}

		socket.on('disconnect', () => {})
	})

	return io
}

export function getIO() {
	return ioInstance
}

export function emitToRooms(rooms, event, payload) {
	if (!ioInstance) return
	const list = Array.isArray(rooms) ? rooms : [rooms]
	for (const room of list.filter(Boolean)) {
		ioInstance.to(room).emit(event, payload)
	}
}

export function emitAll(event, payload) {
	if (!ioInstance) return
	ioInstance.emit(event, payload)
}
