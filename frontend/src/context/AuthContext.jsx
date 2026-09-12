import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)
const USER_STORAGE_KEY = 'rescue-connection-user'

export function AuthProvider({ children }) {
	const [user, setUser] = useState(() => {
		const savedUser = localStorage.getItem(USER_STORAGE_KEY)
		if (!savedUser) return null

		try {
			return JSON.parse(savedUser)
		} catch {
			localStorage.removeItem(USER_STORAGE_KEY)
			return null
		}
	})

	function signIn(nextUser) {
		localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser))
		setUser(nextUser)
	}

	function signOut() {
		localStorage.removeItem(USER_STORAGE_KEY)
		setUser(null)
	}

	return <AuthContext.Provider value={{ user, signIn, signOut }}>{children}</AuthContext.Provider>
}

export function useAuth() { return useContext(AuthContext) }