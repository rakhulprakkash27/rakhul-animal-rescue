import { v2 as cloudinary } from 'cloudinary'

const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim()
const apiKey = process.env.CLOUDINARY_API_KEY?.trim()
const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim()

const configured = Boolean(cloudName && apiKey && apiSecret)

if (configured) {
	cloudinary.config({
		cloud_name: cloudName,
		api_key: apiKey,
		api_secret: apiSecret,
		secure: true,
	})
}

export function isCloudinaryConfigured() {
	return configured
}

export async function uploadBufferToCloudinary(buffer, folder = 'animal-rescue-connection') {
	if (!configured) {
		const error = new Error('Cloudinary is not configured.')
		error.status = 503
		throw error
	}

	return new Promise((resolve, reject) => {
		const stream = cloudinary.uploader.upload_stream(
			{
				folder,
				resource_type: 'image',
				transformation: [
					{ width: 1600, height: 1600, crop: 'limit' },
					{ quality: 'auto:good', fetch_format: 'auto' },
				],
			},
			(error, result) => {
				if (error) return reject(error)
				return resolve({
					url: result.secure_url,
					publicId: result.public_id,
					width: result.width,
					height: result.height,
					bytes: result.bytes,
				})
			},
		)
		stream.end(buffer)
	})
}

export async function deleteCloudinaryImage(publicId) {
	if (!configured || !publicId) return
	try {
		await cloudinary.uploader.destroy(publicId, { resource_type: 'image' })
	} catch (error) {
		console.error('Unable to delete Cloudinary image:', error.message)
	}
}

export { cloudinary }
