const EARTH_RADIUS_KM = 6371

function toRadians(degrees) {
	return (degrees * Math.PI) / 180
}

export function calculateDistanceKm(from, to) {
	if (!from || !to) return null
	const lat1 = Number(from.lat)
	const lng1 = Number(from.lng)
	const lat2 = Number(to.lat)
	const lng2 = Number(to.lng)
	if (![lat1, lng1, lat2, lng2].every(Number.isFinite)) return null

	const dLat = toRadians(lat2 - lat1)
	const dLng = toRadians(lng2 - lng1)
	const a =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2
	const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
	return Number((EARTH_RADIUS_KM * c).toFixed(1))
}
