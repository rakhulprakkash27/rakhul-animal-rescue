import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
	ArrowUpRight,
	Bell,
	CheckCheck,
	CheckCircle2,
	Clock,
	FileText,
	HeartHandshake,
	MapPin,
	RefreshCw,
	ShieldAlert,
	Truck,
	Users,
} from 'lucide-react'
import AdminNav from '../../components/AdminNav.jsx'
import Navbar from '../../components/Navbar.jsx'
import Footer from '../../components/Footer.jsx'
import StatusBadge, { EmergencyBadge } from '../../components/StatusBadge.jsx'
import { ReportListSkeleton, StatSkeleton } from '../../components/Skeletons.jsx'
import { useToast } from '../../components/ToastProvider.jsx'
import { useSocket } from '../../hooks/useSocket.js'
import { getReportImageUrl } from '../../services/imageUrl.js'
import { rescueService } from '../../services/rescueService.js'

export default function AdminDashboard() {
	const [notifications, setNotifications] = useState([])
	const [unreadCount, setUnreadCount] = useState(0)
	const [dashboard, setDashboard] = useState(null)
	const [isLoading, setIsLoading] = useState(true)
	const [loadError, setLoadError] = useState('')
	const navigate = useNavigate()
	const toast = useToast()

	const loadAll = useCallback(async (showError = false) => {
		try {
			const [dashRes, notifRes] = await Promise.all([
				rescueService.getAdminDashboard(),
				rescueService.listNotifications(),
			])
			setDashboard(dashRes.data)
			setNotifications(notifRes.data.notifications || [])
			setUnreadCount(notifRes.data.unreadCount || 0)
			setLoadError('')
		} catch (error) {
			const msg = error.response?.data?.message || 'Admin dashboard could not be loaded.'
			setLoadError(msg)
			if (showError) toast(msg, 'error')
		} finally {
			setIsLoading(false)
		}
	}, [toast])

	useEffect(() => {
		loadAll(true)
	}, [loadAll])

	useSocket({
		'rescue:created': () => loadAll(),
		'rescue:updated': () => loadAll(),
		'notification:new': () => loadAll(),
	})

	async function openNotification(notification) {
		if (!notification.readAt) {
			try {
				await rescueService.markNotificationRead(notification.id)
				setUnreadCount((c) => Math.max(0, c - 1))
				setNotifications((prev) =>
					prev.map((item) => (item.id === notification.id ? { ...item, readAt: new Date().toISOString() } : item)),
				)
			} catch {
				// ignore
			}
		}
		if (notification.request?.id) {
			navigate(`/admin/requests/${notification.request.id}`)
		}
	}

	async function handleMarkAllRead() {
		try {
			await rescueService.markAllNotificationsRead()
			setUnreadCount(0)
			setNotifications((prev) => prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })))
			toast('All notifications marked as read.', 'success')
		} catch {
			toast('Could not mark notifications as read.', 'error')
		}
	}

	const stats = dashboard?.stats
	const breakdown = stats?.statusBreakdown || { pending: 0, accepted: 0, inProgress: 0, rescued: 0, rejected: 0 }
	const totalForBar = Math.max(breakdown.pending + breakdown.accepted + breakdown.inProgress + breakdown.rescued, 1)

	const statCards = [
		{ label: 'Total reports', value: stats?.total ?? 0, icon: FileText, tint: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' },
		{ label: 'Pending verification', value: stats?.pendingVerification ?? 0, icon: ShieldAlert, tint: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300' },
		{ label: 'Active rescues', value: stats?.active ?? 0, icon: Truck, tint: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300' },
		{ label: 'Safely rescued', value: stats?.completed ?? 0, icon: CheckCircle2, tint: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200' },
		{ label: 'Registered users', value: stats?.totalUsers ?? 0, icon: Users, tint: 'bg-slate-100 text-slate-700 dark:bg-slate-800/60 dark:text-slate-200' },
		{ label: 'Available teams', value: `${stats?.rescueTeamsAvailable ?? 0}/${stats?.totalTeams ?? 0}`, icon: HeartHandshake, tint: 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300' },
	]

	return (
		<div className="min-h-screen flex flex-col">
			<Navbar />

			<main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
				<div className="flex flex-wrap items-end justify-between gap-4">
					<div>
						<p className="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-1.5">
							Admin control center
						</p>
						<h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink-primary)]">
							Rescue operations
						</h1>
						<p className="mt-1.5 text-sm text-[var(--ink-muted)]">
							Monitor live alerts, assign rescue teams, review flagged uploads, and manage users.
						</p>
					</div>
					<button
						type="button"
						onClick={() => {
							setIsLoading(true)
							loadAll(true)
						}}
						className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-bold text-[var(--ink-primary)] hover:border-emerald-400 transition-colors cursor-pointer"
					>
						<RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} /> Refresh
					</button>
				</div>

				<AdminNav />

				{isLoading ? (
					<>
						<StatSkeleton count={4} />
						<ReportListSkeleton count={4} />
					</>
				) : loadError ? (
					<div role="alert" className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-5 text-sm text-rose-800 dark:text-rose-200">
						{loadError}
					</div>
				) : (
					<>
						{/* KPI Cards */}
						<section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
							{statCards.map((card, i) => {
								const Icon = card.icon
								return (
									<motion.article
										key={card.label}
										initial={{ opacity: 0, y: 12 }}
										animate={{ opacity: 1, y: 0 }}
										transition={{ delay: i * 0.04 }}
										className="surface-card rounded-2xl p-4 space-y-3"
									>
										<span className={`grid h-9 w-9 place-items-center rounded-xl ${card.tint}`}>
											<Icon className="h-4 w-4" />
										</span>
										<div>
											<p className="text-2xl font-extrabold text-[var(--ink-primary)] tracking-tight">{card.value}</p>
											<p className="text-[11px] font-medium text-[var(--ink-muted)] mt-0.5">{card.label}</p>
										</div>
									</motion.article>
								)
							})}
						</section>

						{/* Status breakdown bar */}
						<section className="surface-card rounded-3xl p-6 space-y-4">
							<div className="flex flex-wrap items-center justify-between gap-2">
								<h2 className="text-base font-bold text-[var(--ink-primary)]">Case status breakdown</h2>
								<Link to="/admin/requests" className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1">
									Manage all reports <ArrowUpRight className="h-3.5 w-3.5" />
								</Link>
							</div>
							<div className="h-3.5 w-full rounded-full overflow-hidden flex bg-[var(--bg-soft)]">
								<div style={{ width: `${(breakdown.pending / totalForBar) * 100}%` }} className="bg-amber-400 transition-all duration-500" title={`Pending: ${breakdown.pending}`} />
								<div style={{ width: `${(breakdown.accepted / totalForBar) * 100}%` }} className="bg-sky-500 transition-all duration-500" title={`Accepted: ${breakdown.accepted}`} />
								<div style={{ width: `${(breakdown.inProgress / totalForBar) * 100}%` }} className="bg-indigo-500 transition-all duration-500" title={`In Progress: ${breakdown.inProgress}`} />
								<div style={{ width: `${(breakdown.rescued / totalForBar) * 100}%` }} className="bg-emerald-500 transition-all duration-500" title={`Rescued: ${breakdown.rescued}`} />
							</div>
							<div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
								<span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Pending: <strong>{breakdown.pending}</strong></span>
								<span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-sky-500" /> Accepted: <strong>{breakdown.accepted}</strong></span>
								<span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-indigo-500" /> In Progress: <strong>{breakdown.inProgress}</strong></span>
								<span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Rescued: <strong>{breakdown.rescued}</strong></span>
							</div>
						</section>

						{/* Live notifications + recent reports grid */}
						<div className="grid gap-6 lg:grid-cols-12">
							<section className="lg:col-span-7 surface-card rounded-3xl overflow-hidden">
								<div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-6 py-4">
									<div className="flex items-center gap-2.5">
										<span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
											<Bell className="h-4 w-4" />
										</span>
										<div>
											<h2 className="text-sm font-bold text-[var(--ink-primary)]">Rescue alerts</h2>
											<p className="text-xs text-[var(--ink-muted)]">{unreadCount} unread</p>
										</div>
									</div>
									{unreadCount > 0 && (
										<button
											type="button"
											onClick={handleMarkAllRead}
											className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-soft)] px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer"
										>
											<CheckCheck className="h-3.5 w-3.5" /> Mark all read
										</button>
									)}
								</div>

								<div className="divide-y divide-[var(--border-subtle)] max-h-[480px] overflow-y-auto">
									{notifications.length === 0 ? (
										<p className="p-10 text-center text-xs text-[var(--ink-muted)]">
											No alerts yet. New rescue submissions will appear here in real time.
										</p>
									) : (
										notifications.map((notification) => {
											const report = notification.request
											return (
												<button
													key={notification.id}
													type="button"
													onClick={() => openNotification(notification)}
													className={`w-full flex items-center gap-3.5 px-5 py-4 text-left hover:bg-[var(--bg-soft)]/70 transition-colors cursor-pointer ${
														!notification.readAt ? 'bg-emerald-50/50 dark:bg-emerald-950/20' : ''
													}`}
												>
													{report?.imagePath ? (
														<img
															src={getReportImageUrl(report.imagePath)}
															alt={report.animalType}
															className="h-12 w-12 shrink-0 rounded-xl object-cover border border-[var(--border-subtle)]"
														/>
													) : (
														<span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300">
															<Clock className="h-5 w-5" />
														</span>
													)}
													<div className="min-w-0 flex-1 space-y-0.5">
														<div className="flex items-center gap-2">
															{!notification.readAt && <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />}
															<p className="text-xs font-bold text-[var(--ink-primary)] truncate">{notification.title}</p>
														</div>
														<p className="text-xs text-[var(--ink-muted)] truncate">{notification.message}</p>
														<p className="text-[10px] text-[var(--ink-muted)]">
															{new Date(notification.createdAt).toLocaleString()}
														</p>
													</div>
													<ArrowUpRight className="h-4 w-4 shrink-0 text-emerald-600" />
												</button>
											)
										})
									)}
								</div>
							</section>

							<section className="lg:col-span-5 surface-card rounded-3xl overflow-hidden">
								<div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-6 py-4">
									<h2 className="text-sm font-bold text-[var(--ink-primary)]">Latest reports</h2>
									<Link to="/admin/requests" className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline">
										View all
									</Link>
								</div>
								<div className="divide-y divide-[var(--border-subtle)]">
									{!dashboard?.recentReports?.length ? (
										<p className="p-10 text-center text-xs text-[var(--ink-muted)]">No rescue reports submitted yet.</p>
									) : (
										dashboard.recentReports.map((report) => (
											<Link
												key={report.id}
												to={`/admin/requests/${report.id}`}
												className="block px-5 py-3.5 hover:bg-[var(--bg-soft)]/70 transition-colors space-y-1.5"
											>
												<div className="flex items-center justify-between gap-2">
													<span className="text-xs font-bold text-[var(--ink-primary)]">{report.animalType} rescue</span>
													<StatusBadge status={report.status} showIcon={false} />
												</div>
												<p className="text-xs text-[var(--ink-muted)] truncate flex items-center gap-1">
													<MapPin className="h-3 w-3 text-emerald-600 shrink-0" />
													{report.location}
												</p>
												<div className="flex items-center justify-between gap-2">
													<EmergencyBadge level={report.emergencyLevel} />
													<span className="text-[10px] text-[var(--ink-muted)]">
														{report.assignedTeamName || 'Unassigned'}
													</span>
												</div>
											</Link>
										))
									)}
								</div>
							</section>
						</div>
					</>
				)}
			</main>

			<Footer />
		</div>
	)
}
