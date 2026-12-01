import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Navbar from '../../components/Navbar.jsx'
import { useToast } from '../../components/ToastProvider.jsx'
import { rescueService } from '../../services/rescueService.js'
import { getReportImageUrl } from '../../services/imageUrl.js'

function formatDate(value) {
	return value ? new Date(value).toLocaleString() : 'Date unavailable'
}

export default function AdminDashboard() {
	const [notifications, setNotifications] = useState([])
	const [unreadCount, setUnreadCount] = useState(0)
	const [isLoading, setIsLoading] = useState(true)
	const [loadError, setLoadError] = useState('')
	const [panelOpen, setPanelOpen] = useState(true)
	const [stats, setStats] = useState(null)
	const navigate = useNavigate()
	const toast = useToast()

	const loadNotifications = useCallback(async (showErrorToast = false) => {
		try {
			const { data } = await rescueService.listNotifications()
			setNotifications(data.notifications)
			setUnreadCount(data.unreadCount)
			setLoadError('')
		} catch (error) {
			const message = error.response?.data?.message || 'Notifications could not be loaded.'
			setLoadError(message)
			if (showErrorToast) toast(message, 'error')
		} finally {
			setIsLoading(false)
		}
	}, [toast])

	useEffect(() => {
		loadNotifications(true)
		rescueService.getAdminDashboard()
			.then(({ data }) => setStats(data.stats))
			.catch(() => setStats(null))
		const timer = setInterval(() => loadNotifications(), 30000)
		return () => clearInterval(timer)
	}, [loadNotifications])

	async function openNotification(notification) {
		if (!notification.readAt) {
			try {
				await rescueService.markNotificationRead(notification.id)
				setUnreadCount((count) => Math.max(0, count - 1))
				setNotifications((current) => current.map((item) => item.id === notification.id
					? { ...item, readAt: new Date().toISOString() }
					: item))
			} catch {
				toast('The report will open, but this notification could not be marked as read.', 'warning')
			}
		}
		navigate(`/admin/requests/${notification.request.id}`)
	}

	return (
		<>
			<Navbar />
			<main className="dashboard-page">
				<div className="dashboard-heading">
					<div>
						<p className="eyebrow"><span className="eyebrow-dot" />Rescue coordination</p>
						<h1>Rescue team dashboard</h1>
						<p>Review new animal reports and keep each rescue request moving.</p>
					</div>
					<button
						className="notification-bell"
						type="button"
						aria-label={`Notifications: ${unreadCount} new rescue requests`}
						aria-expanded={panelOpen}
						onClick={() => setPanelOpen((open) => !open)}
					>
						<svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
							<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
							<path d="M10 21h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
						</svg>
						{unreadCount > 0 && <span className="notification-count">{unreadCount > 99 ? '99+' : unreadCount}</span>}
					</button>
				</div>
				{stats ? (
					<section className="stats-grid" aria-label="Admin rescue statistics">
						<article><span>Total reports</span><strong>{stats.total}</strong></article>
						<article><span>Pending verification</span><strong>{stats.pendingVerification}</strong></article>
						<article><span>Active cases</span><strong>{stats.active}</strong></article>
						<article><span>Completed rescues</span><strong>{stats.completed}</strong></article>
						<article><span>Registered users</span><strong>{stats.totalUsers}</strong></article>
						<article><span>Teams available</span><strong>{stats.rescueTeamsAvailable}</strong></article>
					</section>
				) : null}
				<div className="admin-shortcuts">
					<Link className="button button-secondary" to="/admin/verification">Review pending verification</Link>
					<Link className="button button-secondary" to="/admin/requests">All rescue reports</Link>
				</div>
				<section className="notification-panel" aria-label="New rescue requests">
					<div className="notification-panel-heading">
						<div><h2>Rescue notifications</h2><p>{unreadCount} new {unreadCount === 1 ? 'request' : 'requests'}</p></div>
						<button className="text-button" type="button" onClick={() => loadNotifications(true)}>Refresh</button>
					</div>
					{panelOpen && (
						<div className="notification-list">
							{isLoading ? <p className="dashboard-empty">Loading new rescue requests…</p> : null}
							{!isLoading && loadError
								? <div className="dashboard-error" role="alert">{loadError}<button className="text-button" type="button" onClick={() => loadNotifications(true)}>Try again</button></div>
								: null}
							{!isLoading && !loadError && notifications.length === 0
								? <p className="dashboard-empty">No rescue requests yet. New reports will appear here automatically.</p>
								: null}
							{notifications.map((notification) => {
								const report = notification.request
								return (
									<button
										key={notification.id}
										className={`notification-item ${notification.readAt ? 'is-read' : 'is-unread'}`}
										type="button"
										onClick={() => openNotification(notification)}
									>
										{report.imagePath
											? <img className="notification-image" src={getReportImageUrl(report.imagePath)} alt={`${report.animalType} report`} />
											: <span className="notification-image notification-image-placeholder" aria-hidden="true">🐾</span>}
										<span className="notification-copy">
											<span className="notification-title">{report.animalType} rescue request · {report.status}</span>
											<span>{report.location}</span>
											<span>Reported by {report.reporterName} · {formatDate(report.createdAt)}</span>
										</span>
										<span className="notification-open">View details ↗</span>
									</button>
								)
							})}
						</div>
					)}
				</section>
				<p className="dashboard-footnote">This panel checks for new requests every 30 seconds. Open a notification to view contact details and update its rescue status.</p>
			</main>
		</>
	)
}
