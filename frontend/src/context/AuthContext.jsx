import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { authService } from '../services/authService.js'

const AuthContext = createContext(null)
const USER_STORAGE_KEY = 'rescue-connection-user'
const TOKEN_STORAGE_KEY = 'rescue-connection-token'

function readSavedUser() {
	if (!localStorage.getItem(TOKEN_STORAGE_KEY)) {
		localStorage.removeItem(USER_STORAGE_KEY)
		return null
	}
	try {
		return JSON.parse(localStorage.getItem(USER_STORAGE_KEY) || 'null')
	} catch {
		localStorage.removeItem(USER_STORAGE_KEY)
		localStorage.removeItem(TOKEN_STORAGE_KEY)
		return null
	}
}

export function AuthProvider({ children }) {
	const [user, setUser] = useState(readSavedUser)
	const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || '')
	const [checkingSession, setCheckingSession] = useState(Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)))

	const signIn = useCallback(({ user: nextUser, token: nextToken }) => {
		localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser))
		localStorage.setItem(TOKEN_STORAGE_KEY, nextToken)
		setUser(nextUser)
		setToken(nextToken)
	}, [])

	const signOut = useCallback(() => {
		localStorage.removeItem(USER_STORAGE_KEY)
		localStorage.removeItem(TOKEN_STORAGE_KEY)
		setUser(null)
		setToken('')
	}, [])

	const updateUser = useCallback((nextUser) => {
		localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser))
		setUser(nextUser)
	}, [])

	// Keep role & team info fresh from server on mount
	useEffect(() => {
		if (!token) {
			setCheckingSession(false)
			return
		}
		let active = true
		authService
			.me()
			.then(({ data }) => {
				if (active && data?.user) {
					localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user))
					setUser(data.user)
				}
			})
			.catch((error) => {
				if (active && error.response?.status === 401) {
					signOut()
				}
			})
			.finally(() => {
				if (active) setCheckingSession(false)
			})
		return () => {
			active = false
		}
	}, [token, signOut])

	// Handle expired tokens emitted by axios interceptor
	useEffect(() => {
		const handleExpired = () => signOut()
		window.addEventListener('rescue-auth-expired', handleExpired)
		return () => window.removeEventListener('rescue-auth-expired', handleExpired)
	}, [signOut])

	return (
		<AuthContext.Provider value={{ user, token, checkingSession, signIn, signOut, updateUser }}>
			{children}
		</AuthContext.Provider>
	)
}

export function useAuth() {
	return useContext(AuthContext)
}
