export function requireRole(...roles) {
	return (request, response, next) => {
		if (!request.user || !roles.includes(request.user.role)) {
			return response.status(403).json({ message: 'You do not have permission to access this resource.' })
		}
		return next()
	}
}
