import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
	ArrowUpRight,
	CheckCircle2,
	Clock,
	FileText,
	MapPin,
	PawPrint,
	PlusCircle,
	RefreshCw,
	Truck,
} from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import StatusBadge, { EmergencyBadge } from '../components/StatusBadge.jsx'
import { ReportListSkeleton, StatSkeleton } from '../components/Skeletons.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useSocket } from '../hooks/useSocket.js'
import { getReportImageUrl } from '../services/imageUrl.js'
import { rescueService } from '../services/rescueService.js'

export default function UserDashboard() {
	const { user } = useAuth()
	const [data, setData] = useState({ total: 0, pending: 0, accepted: 0, inProgress: 0, completed: 0, active: 0, recentReports: [] })
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState('')

	const loadDashboard = useCallback(async () => {
		try {
			const { data: next } = await rescueService.getMyDashboard()
			setData(next)
			setError('')
		} catch (loadError) {
			setError(loadError.response?.data?.message || 'Your dashboard could not be loaded.')
		} finally {
			setLoading(false)
		}
	}, [])

	useEffect(() => {
		loadDashboard()
	}, [loadDashboard])

	useSocket({
		'rescue:updated': () => loadDashboard(),
		'rescue:assigned': () => loadDashboard(),
	})

	const statCards = [
		{ label: 'Total reports', value: data.total, icon: FileText, color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' },
		{ label: 'Pending review', value: data.pending, icon: Clock, color: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300' },
		{ label: 'Active rescues', value: (data.accepted || 0) + (data.inProgress || 0), icon: Truck, color: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300' },
		{ label: 'Safely rescued', value: data.completed, icon: CheckCircle2, color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200' },
	]

	return (
		<div className="min-h-screen flex flex-col">
			<Navbar />

			<main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
				<div className="flex flex-wrap items-end justify-between gap-4">
					<div>
						<p className="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-1.5">
							Citizen dashboard
						</p>
						<h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink-primary)]">
							Hello,{' '}
							<span className="font-serif-accent italic font-semibold text-emerald-600 dark:text-emerald-400">
								{user?.name?.split(' ')[0] || 'Friend'}
							</span>
						</h1>
						<p className="mt-1.5 text-sm text-[var(--ink-muted)]">
							Track every animal you have reported and stay informed with real-time updates.
						</p>
					</div>
					<div className="flex items-center gap-2.5">
						<button
							type="button"
							onClick={() => {
								setLoading(true)
								loadDashboard()
							}}
							aria-label="Refresh dashboard"
							className="grid h-10 w-10 place-items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-emerald-400 transition-colors cursor-pointer"
						>
							<RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
						</button>
						<Link
							to="/report"
							className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 transition-all"
						>
							<PlusCircle className="h-4 w-4" /> Report an animal
						</Link>
					</div>
				</div>

				{loading ? (
					<>
						<StatSkeleton count={4} />
						<ReportListSkeleton count={3} />
					</>
				) : error ? (
					<div role="alert" className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-5 text-sm text-rose-800 dark:text-rose-200 flex items-center justify-between gap-4">
						<span>{error}</span>
						<button
							type="button"
							onClick={loadDashboard}
							className="rounded-xl bg-white dark:bg-rose-900/50 px-3 py-1.5 text-xs font-bold cursor-pointer"
						>
							Retry
						</button>
					</div>
				) : (
					<>
						<section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
							{statCards.map((card, index) => {
								const Icon = card.icon
								return (
									<motion.article
										key={card.label}
										initial={{ opacity: 0, y: 14 }}
										animate={{ opacity: 1, y: 0 }}
										transition={{ delay: index * 0.05 }}
										className="surface-card rounded-2xl p-5 flex items-start justify-between gap-3"
									>
										<div>
											<p className="text-xs font-semibold text-[var(--ink-muted)]">{card.label}</p>
											<p className="mt-2 text-3xl font-extrabold text-[var(--ink-primary)] tracking-tight">{card.value}</p>
										</div>
										<span className={`grid h-10 w-10 place-items-center rounded-xl ${card.color}`}>
											<Icon className="h-5 w-5" />
										</span>
									</motion.article>
								)
							})}
						</section>

						<section className="surface-card rounded-3xl overflow-hidden">
							<div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] px-6 py-4">
								<div>
									<h2 className="text-base font-bold text-[var(--ink-primary)]">Recent reports</h2>
									<p className="text-xs text-[var(--ink-muted)]">Your latest animal rescue submissions</p>
								</div>
								<Link
									to="/my-reports"
									className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-soft)] px-3.5 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors"
								>
									View history <ArrowUpRight className="h-3.5 w-3.5" />
								</Link>
							</div>

							{data.recentReports.length === 0 ? (
								<div className="p-12 text-center space-y-3">
									<span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[var(--bg-soft)] text-emerald-600">
										<PawPrint className="h-7 w-7" />
									</span>
									<h3 className="text-base font-bold text-[var(--ink-primary)]">No rescue reports yet</h3>
									<p className="text-xs text-[var(--ink-muted)] max-w-sm mx-auto">
										Spotted an injured or abandoned animal? Submit a quick report with a photo and GPS location.
									</p>
									<Link
										to="/report"
										className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition-colors"
									>
										<PlusCircle className="h-4 w-4" /> Submit your first report
									</Link>
								</div>
							) : (
								<div className="divide-y divide-[var(--border-subtle)]">
									{data.recentReports.map((report) => (
										<Link
											key={report.id}
											to={`/requests/${report.id}`}
											className="flex flex-wrap sm:flex-nowrap items-center gap-4 px-6 py-4 hover:bg-[var(--bg-soft)]/60 transition-colors group"
										>
											{report.imagePath ? (
												<img
													src={getReportImageUrl(report.imagePath)}
													alt={report.animalType}
													className="h-14 w-14 shrink-0 rounded-2xl object-cover border border-[var(--border-subtle)]"
												/>
											) : (
												<span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
													{report.animalType}
												</span>
											)}

											<div className="min-w-0 flex-1 space-y-1">
												<div className="flex flex-wrap items-center gap-2">
													<p className="text-sm font-bold text-[var(--ink-primary)]">{report.animalType} rescue</p>
													<EmergencyBadge level={report.emergencyLevel} />
												</div>
												<p className="text-xs text-[var(--ink-muted)] truncate flex items-center gap-1">
													<MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
													{report.location}
												</p>
												<p className="text-[11px] text-[var(--ink-muted)]">
													{new Date(report.createdAt).toLocaleString()}
													{report.assignedTeamName ? ` · Assigned to ${report.assignedTeamName}` : ''}
												</p>
											</div>

											<div className="flex items-center gap-3 ml-auto">
												<StatusBadge status={report.status} />
												<ArrowUpRight className="h-4 w-4 text-[var(--ink-muted)] group-hover:text-emerald-600 transition-colors" />
											</div>
										</Link>
									))}
								</div>
							)}
						</section>
					</>
				)}
			</main>

			<Footer />
		</div>
	)
}
