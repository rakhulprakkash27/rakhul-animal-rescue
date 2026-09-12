import { useEffect } from 'react'
import { io } from 'socket.io-client'

export function useSocket(onEvent) {
  useEffect(() => { const socket = io(import.meta.env.VITE_SOCKET_URL || window.location.origin); socket.on('notification', onEvent); return () => socket.disconnect() }, [onEvent])
}