export function getReportImageUrl(imagePath) {
	if (!imagePath) return ''

	const apiUrl = import.meta.env.VITE_API_URL
	if (!apiUrl) return imagePath

	const apiOrigin = new URL(apiUrl, window.location.origin).origin
	return new URL(imagePath, apiOrigin).toString()
}
