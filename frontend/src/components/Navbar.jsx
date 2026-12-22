import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
	ArrowUpRight,
	Bell,
	CheckCheck,
	HeartHandshake,
	LayoutDashboard,
	LogOut,
	Menu,
	PawPrint,
	ShieldCheck,
	X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useSocket } from '../hooks/useSocket.js'
import { rescueService } from '../services/rescueService.js'
import InstallAppButton from './InstallAppButton.jsx'

function getInitials(user) {
	const name = user?.name || user?.email || ''
	const words = name.trim().replace(/[._-]+/g, ' ').split(/\s+/).filter(Boolean)
	return words.slice(0, 2).map((word) => word[0].toUpperCase()).join('') || 'U'
}

export default function Navbar() {
	const { user, signOut } = useAuth()
	const location = useLocation()
	const navigate = useNavigate()
	const [mobileOpen, setMobileOpen] = useState(false)
	const [notifOpen, setNotifOpen] = useState(false)
	const [notifications, setNotifications] = useState([])
	const [unreadCount, setUnreadCount] = useState(0)
	const notifRef = useRef(null)

	const isAdmin = user?.role === 'admin'
	const isRescue = user?.role === 'rescue'

	const loadNotifications = useCallback(async () => {
		if (!user) return
		try {
			const { data } = await rescueService.listMyNotifications()
			setNotifications(data.notifications || [])
			setUnreadCount(data.unreadCount || 0)
		} catch {
			// silent fail
		}
	}, [user])

	useEffect(() => {
		loadNotifications()
	}, [loadNotifications, location.pathname])

	useSocket({
		'notification:new': () => loadNotifications(),
		'rescue:updated': () => loadNotifications(),
	})

	useEffect(() => {
		function handleOutsideClick(event) {
			if (notifRef.current && !notifRef.current.contains(event.target)) {
				setNotifOpen(false)
			}
		}
		document.addEventListener('mousedown', handleOutsideClick)
		return () => document.removeEventListener('mousedown', handleOutsideClick)
	}, [])

	useEffect(() => {
		setMobileOpen(false)
	}, [location.pathname])

	async function handleMarkAllRead() {
		try {
			await rescueService.markAllNotificationsRead()
			setUnreadCount(0)
			setNotifications((prev) => prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })))
		} catch {
			// ignore
		}
	}

	async function openNotification(item) {
		setNotifOpen(false)
		if (!item.readAt) {
			try {
				await rescueService.markMyNotificationRead(item.id)
				setUnreadCount((c) => Math.max(0, c - 1))
			} catch {
				// ignore
			}
		}
		if (item.request?.id) {
			navigate(isAdmin ? `/admin/requests/${item.request.id}` : `/requests/${item.request.id}`)
		}
	}

	const navLinks = [
		{ label: 'How it works', to: '/#how-it-works' },
		{ label: 'Rescue teams', to: '/#teams' },
	]

	if (user) {
		if (isAdmin) {
			navLinks.push({ label: 'Admin panel', to: '/admin', icon: ShieldCheck })
		} else if (isRescue) {
			navLinks.push({ label: 'Rescue hub', to: '/rescue', icon: HeartHandshake })
		} else {
			navLinks.push({ label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard })
			navLinks.push({ label: 'My reports', to: '/my-reports' })
		}
	}

	function handleSignOut() {
		signOut()
		navigate('/')
	}

	return (
		<header className="sticky top-0 z-40 border-b border-[var(--border-subtle)]/80 bg-[var(--bg-page)]/85 backdrop-blur-md">
			<div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 h-16">
				<Link to="/" className="inline-flex items-center gap-2.5 group shrink-0">
					<span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-600 text-white shadow-md shadow-emerald-600/25 transition-transform group-hover:scale-105">
						<PawPrint className="h-5 w-5" />
					</span>
					<span className="text-lg font-extrabold tracking-tight text-[var(--ink-primary)]">
						Rescue<span className="text-emerald-600 dark:text-emerald-400">Connection</span>
					</span>
				</Link>

				<nav className="hidden md:flex items-center gap-6" aria-label="Main navigation">
					{navLinks.map((link) => (
						<Link
							key={link.to}
							to={link.to}
							className={`text-sm font-semibold transition-colors ${
								location.pathname === link.to
									? 'text-emerald-600 dark:text-emerald-400'
									: 'text-[var(--ink-secondary)] hover:text-emerald-600 dark:hover:text-emerald-400'
							}`}
						>
							{link.label}
						</Link>
					))}
				</nav>

				<div className="flex items-center gap-2.5">
					<InstallAppButton variant="navbar" className="hidden sm:inline-flex" />
					{user && (
						<div className="relative" ref={notifRef}>
							<button
								type="button"
								onClick={() => {
									setNotifOpen((o) => !o)
									if (!notifOpen) loadNotifications()
								}}
								aria-label={`Notifications (${unreadCount} unread)`}
								className="relative grid h-9 w-9 place-items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-emerald-300 hover:text-emerald-600 transition-colors cursor-pointer"
							>
								<Bell className="h-4 w-4" />
								{unreadCount > 0 && (
									<span className="absolute -top-1 -right-1 grid min-w-[18px] h-[18px] place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-[var(--bg-page)]">
										{unreadCount > 9 ? '9+' : unreadCount}
									</span>
								)}
							</button>

							<AnimatePresence>
								{notifOpen && (
									<motion.div
										initial={{ opacity: 0, y: 8, scale: 0.96 }}
										animate={{ opacity: 1, y: 0, scale: 1 }}
										exit={{ opacity: 0, y: 6, scale: 0.96 }}
										transition={{ duration: 0.16 }}
										className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl surface-card shadow-2xl shadow-emerald-950/15 overflow-hidden z-50"
									>
										<div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
											<div>
												<p className="text-sm font-bold text-[var(--ink-primary)]">Notifications</p>
												<p className="text-xs text-[var(--ink-muted)]">{unreadCount} unread</p>
											</div>
											{unreadCount > 0 && (
												<button
													type="button"
													onClick={handleMarkAllRead}
													className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-soft)] px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 cursor-pointer"
												>
													<CheckCheck className="h-3.5 w-3.5" /> Mark all
												</button>
											)}
										</div>
										<div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)]">
											{notifications.length === 0 ? (
												<p className="px-4 py-8 text-center text-xs text-[var(--ink-muted)]">
													You&apos;re all caught up! Updates will appear here in real time.
												</p>
											) : (
												notifications.slice(0, 8).map((item) => (
													<button
														key={item.id}
														type="button"
														onClick={() => openNotification(item)}
														className={`w-full px-4 py-3 text-left transition-colors hover:bg-[var(--bg-soft)] cursor-pointer flex gap-3 items-start ${
															!item.readAt ? 'bg-emerald-50/60 dark:bg-emerald-950/25' : ''
														}`}
													>
														<span
															className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
																!item.readAt ? 'bg-emerald-500' : 'bg-transparent'
															}`}
														/>
														<div className="min-w-0 flex-1">
															<p className="text-xs font-bold text-[var(--ink-primary)] truncate">{item.title}</p>
															<p className="mt-0.5 text-xs text-[var(--ink-muted)] line-clamp-2">{item.message}</p>
															<p className="mt-1 text-[10px] text-[var(--ink-muted)]">
																{new Date(item.createdAt).toLocaleString()}
															</p>
														</div>
													</button>
												))
											)}
										</div>
									</motion.div>
								)}
							</AnimatePresence>
						</div>
					)}

					{user ? (
						<div className="hidden md:flex items-center gap-2">
							<span
								title={`${user.name} (${user.role})`}
								className="grid h-9 w-9 place-items-center rounded-full bg-emerald-100 dark:bg-emerald-950 text-xs font-bold text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800"
							>
								{getInitials(user)}
							</span>
							<button
								type="button"
								onClick={handleSignOut}
								title="Sign out"
								className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-[var(--ink-secondary)] hover:bg-[var(--bg-soft)] hover:text-rose-600 transition-colors cursor-pointer"
							>
								<LogOut className="h-4 w-4" />
								<span className="hidden lg:inline">Sign out</span>
							</button>
						</div>
					) : (
						<Link
							to="/login"
							className="hidden sm:inline-flex items-center rounded-xl px-3.5 py-2 text-sm font-semibold text-[var(--ink-secondary)] hover:bg-[var(--bg-soft)] hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
						>
							Sign in
						</Link>
					)}

					<Link
						to="/report"
						className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 transition-all hover:-translate-y-0.5 whitespace-nowrap"
					>
						Report animal
						<ArrowUpRight className="h-4 w-4 hidden sm:inline" />
					</Link>

					<button
						type="button"
						onClick={() => setMobileOpen((o) => !o)}
						aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
						className="md:hidden grid h-9 w-9 place-items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] cursor-pointer"
					>
						{mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
					</button>
				</div>
			</div>

			<AnimatePresence>
				{mobileOpen && (
					<motion.div
						initial={{ height: 0, opacity: 0 }}
						animate={{ height: 'auto', opacity: 1 }}
						exit={{ height: 0, opacity: 0 }}
						className="md:hidden overflow-hidden border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]"
					>
						<div className="px-4 py-4 space-y-2">
							{navLinks.map((link) => (
								<Link
									key={link.to}
									to={link.to}
									className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-soft)]"
								>
									{link.label}
								</Link>
							))}
							<div className="pt-2 border-t border-[var(--border-subtle)] space-y-2.5">
								<InstallAppButton variant="button" className="w-full justify-center" />
								<div className="flex items-center justify-between gap-2">
								{user ? (
									<>
										<div className="flex items-center gap-2.5 min-w-0">
											<span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-100 dark:bg-emerald-950 text-xs font-bold text-emerald-800 dark:text-emerald-200">
												{getInitials(user)}
											</span>
											<div className="min-w-0">
												<p className="text-xs font-bold truncate text-[var(--ink-primary)]">{user.name}</p>
												<p className="text-[11px] capitalize text-[var(--ink-muted)]">{user.role}</p>
											</div>
										</div>
										<button
											type="button"
											onClick={handleSignOut}
											className="inline-flex items-center gap-1 rounded-xl bg-rose-50 dark:bg-rose-950/40 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 cursor-pointer"
										>
											<LogOut className="h-3.5 w-3.5" /> Sign out
										</button>
									</>
								) : (
									<div className="grid grid-cols-2 gap-2 w-full">
										<Link to="/login" className="text-center rounded-xl border border-[var(--border-subtle)] py-2 text-sm font-semibold text-[var(--ink-primary)]">
											Sign in
										</Link>
										<Link to="/register" className="text-center rounded-xl bg-[var(--bg-soft)] py-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
											Register
										</Link>
									</div>
								)}
								</div>
							</div>
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</header>
	)
}
