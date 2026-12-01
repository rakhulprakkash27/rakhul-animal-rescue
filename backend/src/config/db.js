import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server'

let mongoMemoryServer

export async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    return
  }

  const mongoUri = process.env.MONGO_URI

  try {
    if (mongoUri) {
      await mongoose.connect(mongoUri)
      console.log('MongoDB connected')
      return
    }
  } catch (error) {
    if (!mongoUri || !error?.message?.includes('ECONNREFUSED')) {
      throw error
    }

    console.warn('MongoDB at local default port is unavailable. Falling back to in-memory MongoDB.')
  }

  mongoMemoryServer = await MongoMemoryServer.create()
  const uri = mongoMemoryServer.getUri()

  await mongoose.connect(uri)
  console.log('MongoDB connected using in-memory server')
}
