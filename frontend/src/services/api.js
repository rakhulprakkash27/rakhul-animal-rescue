import axios from 'axios'

function normalizeApiBase(raw) {
	const value = (raw || '').trim().replace(/\/+$/, '')
	if (!value) return '/api'

	// If someone sets VITE_API_URL to an origin like https://my-api.onrender.com (without /api), append /api automatically
	if (/^https?:\/\//i.test(value)) {
		try {
			const url = new URL(value)
			if (!url.pathname || url.pathname === '/') {
				return `${url.origin}/api`
			}
		} catch {
			return value
		}
	}
	return value
}

export const API_BASE_URL = normalizeApiBase(import.meta.env.VITE_API_URL)

export const api = axios.create({
	baseURL: API_BASE_URL,
	timeout: 25000,
})

api.interceptors.request.use((config) => {
	const token = localStorage.getItem('rescue-connection-token')
	if (token) {
		config.headers.Authorization = `Bearer ${token}`
	}
	return config
})

api.interceptors.response.use(
	(response) => response,
	(error) => {
		if (
			error.response?.status === 401 &&
			!error.config?.url?.includes('/auth/login') &&
			!error.config?.url?.includes('/auth/register')
		) {
			window.dispatchEvent(new Event('rescue-auth-expired'))
		}
		return Promise.reject(error)
	},
)
