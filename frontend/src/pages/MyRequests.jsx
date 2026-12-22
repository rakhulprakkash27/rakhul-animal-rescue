import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, MapPin, PawPrint, PlusCircle, Search } from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import StatusBadge, { EmergencyBadge } from '../components/StatusBadge.jsx'
import { ReportListSkeleton } from '../components/Skeletons.jsx'
import { useSocket } from '../hooks/useSocket.js'
import { getReportImageUrl } from '../services/imageUrl.js'
import { rescueService } from '../services/rescueService.js'

const STATUS_FILTERS = ['all', 'Pending', 'Accepted', 'In Progress', 'Rescued', 'Rejected']

export default function MyRequests() {
	const [reports, setReports] = useState([])
	const [isLoading, setIsLoading] = useState(true)
	const [loadError, setLoadError] = useState('')
	const [search, setSearch] = useState('')
	const [statusFilter, setStatusFilter] = useState('all')

	const loadReports = useCallback(async () => {
		try {
			const { data } = await rescueService.listMyRequests({
				search: search.trim() || undefined,
				status: statusFilter !== 'all' ? statusFilter : undefined,
			})
			setReports(Array.isArray(data) ? data : [])
			setLoadError('')
		} catch (error) {
			setLoadError(error.response?.data?.message || 'Your reports could not be loaded.')
		} finally {
			setIsLoading(false)
		}
	}, [search, statusFilter])

	useEffect(() => {
		const timer = setTimeout(() => loadReports(), search ? 250 : 0)
		return () => clearTimeout(timer)
	}, [loadReports, search])

	useSocket({
		'rescue:updated': () => loadReports(),
		'rescue:assigned': () => loadReports(),
	})

	return (
		<div className="min-h-screen flex flex-col">
			<Navbar />

			<main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
				<div className="flex flex-wrap items-end justify-between gap-4">
					<div>
						<p className="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-1.5">
							Rescue history
						</p>
						<h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink-primary)]">
							My Reports
						</h1>
						<p className="mt-1.5 text-sm text-[var(--ink-muted)]">
							Search, filter, and follow every rescue submission in real time.
						</p>
					</div>
					<Link
						to="/report"
						className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 transition-all"
					>
						<PlusCircle className="h-4 w-4" /> New report
					</Link>
				</div>

				{/* Search & status filter bar */}
				<div className="surface-card rounded-2xl p-4 space-y-3">
					<div className="relative">
						<Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-muted)]" />
						<input
							value={search}
							onChange={(e) => setSearch(e.target.value)}
							placeholder="Search by location, animal type, team, or report ID..."
							className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] pl-10 pr-4 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-emerald-500 focus:outline-none"
						/>
					</div>

					<div className="flex flex-wrap gap-2">
						{STATUS_FILTERS.map((status) => (
							<button
								key={status}
								type="button"
								onClick={() => setStatusFilter(status)}
								className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
									statusFilter === status
										? 'bg-emerald-600 text-white shadow-sm'
										: 'bg-[var(--bg-soft)] text-[var(--ink-secondary)] hover:text-emerald-700 dark:hover:text-emerald-300'
								}`}
							>
								{status === 'all' ? 'All statuses' : status}
							</button>
						))}
					</div>
				</div>

				{isLoading ? (
					<ReportListSkeleton count={4} />
				) : loadError ? (
					<div role="alert" className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-5 text-sm text-rose-800 dark:text-rose-200 flex items-center justify-between gap-4">
						<span>{loadError}</span>
						<button
							type="button"
							onClick={loadReports}
							className="rounded-xl bg-white dark:bg-rose-900/50 px-3 py-1.5 text-xs font-bold cursor-pointer"
						>
							Try again
						</button>
					</div>
				) : reports.length === 0 ? (
					<section className="surface-card rounded-3xl p-12 text-center space-y-3">
						<span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[var(--bg-soft)] text-emerald-600">
							<PawPrint className="h-7 w-7" />
						</span>
						<h2 className="text-lg font-bold text-[var(--ink-primary)]">
							{search || statusFilter !== 'all' ? 'No matching reports found' : 'No reports yet'}
						</h2>
						<p className="text-xs text-[var(--ink-muted)] max-w-sm mx-auto">
							{search || statusFilter !== 'all'
								? 'Try clearing your search or selecting a different status filter.'
								: 'When you report an animal in need, its rescue progress will appear here.'}
						</p>
						{!search && statusFilter === 'all' && (
							<Link
								to="/report"
								className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
							>
								Submit a report
							</Link>
						)}
					</section>
				) : (
					<div className="grid gap-3.5">
						{reports.map((report) => (
							<Link
								key={report.id}
								to={`/requests/${report.id}`}
								className="surface-card rounded-2xl p-4 sm:p-5 flex flex-wrap sm:flex-nowrap items-center gap-4 hover:border-emerald-300 dark:hover:border-emerald-700 hover:shadow-md transition-all group"
							>
								{report.imagePath ? (
									<img
										src={getReportImageUrl(report.imagePath)}
										alt={`${report.animalType} report`}
										className="h-16 w-16 shrink-0 rounded-2xl object-cover border border-[var(--border-subtle)]"
									/>
								) : (
									<span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
										{report.animalType}
									</span>
								)}

								<div className="min-w-0 flex-1 space-y-1">
									<div className="flex flex-wrap items-center gap-2">
										<p className="text-sm font-bold text-[var(--ink-primary)]">{report.animalType} rescue</p>
										<EmergencyBadge level={report.emergencyLevel} />
										<span className="text-[11px] font-mono text-[var(--ink-muted)]">#{report.id.slice(-6)}</span>
									</div>
									<p className="text-xs text-[var(--ink-secondary)] truncate flex items-center gap-1">
										<MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
										{report.location}
									</p>
									<p className="text-[11px] text-[var(--ink-muted)]">
										Submitted {new Date(report.createdAt).toLocaleString()}
										{report.assignedTeamName ? ` · Team: ${report.assignedTeamName}` : ''}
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
			</main>

			<Footer />
		</div>
	)
}
