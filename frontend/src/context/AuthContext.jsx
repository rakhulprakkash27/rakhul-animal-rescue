import { createContext, useContext, useState } from 'react'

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

	function signIn({ user: nextUser, token }) {
		localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser))
		localStorage.setItem(TOKEN_STORAGE_KEY, token)
		setUser(nextUser)
	}

	function signOut() {
		localStorage.removeItem(USER_STORAGE_KEY)
		localStorage.removeItem(TOKEN_STORAGE_KEY)
		setUser(null)
	}

	return <AuthContext.Provider value={{ user, signIn, signOut }}>{children}</AuthContext.Provider>
}

export function useAuth() {
	return useContext(AuthContext)
}
