import multer from 'multer'
import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_BYTES } from '../utils/validators.js'

const storage = multer.memoryStorage()

const uploader = multer({
	storage,
	limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
	fileFilter(_request, file, callback) {
		if (!ALLOWED_IMAGE_MIME_TYPES[file.mimetype]) {
			const error = new Error('Upload a JPG, PNG, or WebP animal image.')
			error.status = 400
			return callback(error)
		}
		return callback(null, true)
	},
})

export function uploadMiddleware(request, response, next) {
	const contentType = request.headers['content-type'] || ''
	if (!contentType.includes('multipart/form-data')) {
		return next()
	}

	return uploader.single('image')(request, response, (error) => {
		if (!error) return next()
		if (error.code === 'LIMIT_FILE_SIZE') {
			return response.status(413).json({ message: 'Animal images must be 10 MB or smaller.' })
		}
		return response.status(error.status || 400).json({ message: error.message || 'Invalid image upload.' })
	})
}
