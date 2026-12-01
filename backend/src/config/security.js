import { randomBytes } from 'node:crypto'

export const jwtSecret = process.env.JWT_SECRET || (
	process.env.NODE_ENV === 'production' ? null : randomBytes(32).toString('hex')
)

if (!process.env.JWT_SECRET) {
	console.warn(process.env.NODE_ENV === 'production'
		? 'JWT_SECRET is missing; sign-in and registration will be unavailable.'
		: 'JWT_SECRET is missing; using a temporary development key that resets sessions on restart.')
}
