export function getReportImageUrl(imagePath) {
	if (!imagePath) return ''
	if (/^https?:\/\//i.test(imagePath) || imagePath.startsWith('data:') || imagePath.startsWith('blob:')) {
		return imagePath
	}

	const apiUrl = import.meta.env.VITE_API_URL?.trim()
	if (!apiUrl) return imagePath

	try {
		const apiOrigin = new URL(apiUrl, window.location.origin).origin
		return new URL(imagePath, apiOrigin).toString()
	} catch {
		return imagePath
	}
}
