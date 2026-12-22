import { randomBytes } from 'node:crypto'

export const isProduction = process.env.NODE_ENV === 'production'

export const jwtSecret =
	process.env.JWT_SECRET || (isProduction ? null : randomBytes(32).toString('hex'))

export const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '7d'

if (!process.env.JWT_SECRET) {
	console.warn(
		isProduction
			? 'JWT_SECRET is missing; sign-in and registration will be unavailable.'
			: 'JWT_SECRET is missing; using a temporary development key that resets sessions on restart.',
	)
}

export function getAllowedOrigins() {
	const raw = [
		process.env.CLIENT_URL,
		process.env.CORS_ORIGINS,
		process.env.FRONTEND_URL,
	]
		.filter(Boolean)
		.join(',')

	const configured = raw
		.split(',')
		.map((origin) => origin.trim().replace(/\/+$/, ''))
		.filter(Boolean)

	if (!isProduction) {
		configured.push(
			'http://localhost:5173',
			'http://127.0.0.1:5173',
			'http://localhost:4173',
			'http://127.0.0.1:4173',
		)
	}

	return [...new Set(configured)]
}

export function isOriginAllowed(origin) {
	// Allow server-to-server, curl, health checks (no Origin header)
	if (!origin) return true

	const normalized = origin.trim().replace(/\/+$/, '')
	const allowed = getAllowedOrigins()

	if (allowed.includes('*')) return true
	if (allowed.includes(normalized)) return true

	// Allow Vercel preview deployments if explicitly enabled
	if (process.env.ALLOW_VERCEL_PREVIEWS === 'true' && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalized)) {
		return true
	}

	return false
}
