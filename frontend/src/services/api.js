import axios from 'axios'

const rawBase = import.meta.env.VITE_API_URL?.trim()
export const API_BASE_URL = rawBase ? rawBase.replace(/\/+$/, '') : '/api'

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
