import mongoose from 'mongoose'

let mongoMemoryServer = null
let activeMode = 'disconnected'
let connectPromise = null

export function getDatabaseStatus() {
	const readyStates = {
		0: 'disconnected',
		1: 'connected',
		2: 'connecting',
		3: 'disconnecting',
	}
	return {
		state: readyStates[mongoose.connection.readyState] || 'unknown',
		mode: activeMode,
		connected: mongoose.connection.readyState === 1,
	}
}

async function migrateLegacyIndexes() {
	try {
		const db = mongoose.connection.db
		if (!db) return
		const collections = await db.listCollections({ name: 'notifications' }).toArray()
		if (!collections.length) return
		const indexes = await db.collection('notifications').indexes()
		const legacyUnique = indexes.find((idx) => idx.name === 'request_1' && idx.unique)
		if (legacyUnique) {
			await db.collection('notifications').dropIndex('request_1')
			console.log('Dropped legacy unique index notifications.request_1')
		}
	} catch (error) {
		if (error.codeName !== 'IndexNotFound') {
			console.warn('Index check note:', error.message)
		}
	}
}

async function establishConnection() {
	if (mongoose.connection.readyState === 1) {
		return getDatabaseStatus()
	}

	const mongoUri = process.env.MONGO_URI?.trim()
	const isProduction = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1'

	if (mongoUri) {
		try {
			await mongoose.connect(mongoUri, {
				serverSelectionTimeoutMS: 10000,
				bufferCommands: false,
			})
			activeMode = mongoUri.includes('mongodb+srv://') ? 'atlas' : 'external'
			console.log(`MongoDB connected (${activeMode})`)
			await migrateLegacyIndexes()
			return getDatabaseStatus()
		} catch (error) {
			const isLocalRefused =
				!isProduction &&
				(mongoUri.includes('127.0.0.1') || mongoUri.includes('localhost')) &&
				error?.message?.includes('ECONNREFUSED')

			if (!isLocalRefused) {
				const safeError = new Error('Unable to connect to MongoDB. Check MONGO_URI and Atlas network access.')
				safeError.status = 503
				safeError.cause = error
				throw safeError
			}
			console.warn('Local MongoDB is unavailable. Falling back to in-memory MongoDB for development.')
		}
	} else if (isProduction) {
		const error = new Error('MONGO_URI is not configured in production environment variables.')
		error.status = 503
		throw error
	}

	// Lazy dynamic import: NEVER loads or bundles mongodb-memory-server in production/serverless
	const { MongoMemoryServer } = await import('mongodb-memory-server')
	mongoMemoryServer = await MongoMemoryServer.create()
	const uri = mongoMemoryServer.getUri()
	await mongoose.connect(uri)
	activeMode = 'memory-dev'
	console.log('MongoDB connected using in-memory server (local development only)')
	return getDatabaseStatus()
}

export async function connectDatabase() {
	if (mongoose.connection.readyState === 1) {
		return getDatabaseStatus()
	}
	if (!connectPromise) {
		connectPromise = establishConnection().finally(() => {
			connectPromise = null
		})
	}
	return connectPromise
}

export async function disconnectDatabase() {
	await mongoose.disconnect()
	if (mongoMemoryServer) {
		await mongoMemoryServer.stop()
		mongoMemoryServer = null
	}
	activeMode = 'disconnected'
}
