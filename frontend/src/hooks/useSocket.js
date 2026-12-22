import { useEffect, useRef } from 'react'
import { io } from 'socket.io-client'
import { useAuth } from '../context/AuthContext.jsx'

function resolveSocketUrl() {
	const explicit = import.meta.env.VITE_SOCKET_URL?.trim()
	if (explicit) return explicit

	const apiUrl = import.meta.env.VITE_API_URL?.trim()
	if (apiUrl && /^https?:\/\//i.test(apiUrl)) {
		try {
			return new URL(apiUrl).origin
		} catch {
			// fall through
		}
	}

	return window.location.origin
}

export function useSocket(handlers = {}) {
	const { token } = useAuth()
	const handlersRef = useRef(handlers)

	useEffect(() => {
		handlersRef.current = handlers
	})

	useEffect(() => {
		if (!token) return undefined

		const socket = io(resolveSocketUrl(), {
			auth: { token },
			transports: ['websocket', 'polling'],
			reconnectionAttempts: 5,
			reconnectionDelay: 2000,
		})

		const events = ['notification:new', 'rescue:created', 'rescue:updated', 'rescue:assigned']
		for (const event of events) {
			socket.on(event, (payload) => {
				handlersRef.current[event]?.(payload)
			})
		}

		return () => {
			socket.disconnect()
		}
	}, [token])
}
