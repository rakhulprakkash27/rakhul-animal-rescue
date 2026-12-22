import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Loader2, MapPin, Search } from 'lucide-react'
import AdminNav from '../../components/AdminNav.jsx'
import Navbar from '../../components/Navbar.jsx'
import Footer from '../../components/Footer.jsx'
import StatusBadge, { EmergencyBadge } from '../../components/StatusBadge.jsx'
import { ReportListSkeleton } from '../../components/Skeletons.jsx'
import { useToast } from '../../components/ToastProvider.jsx'
import { useSocket } from '../../hooks/useSocket.js'
import { getReportImageUrl } from '../../services/imageUrl.js'
import { rescueService } from '../../services/rescueService.js'

const STATUS_OPTIONS = ['all', 'Pending', 'Accepted', 'In Progress', 'Rescued', 'Rejected']

export default function AllRequests() {
	const toast = useToast()
	const [reports, setReports] = useState([])
	const [teams, setTeams] = useState([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState('')
	const [search, setSearch] = useState('')
	const [animal, setAnimal] = useState('')
	const [emergency, setEmergency] = useState('')
	const [status, setStatus] = useState('all')
	const [busyId, setBusyId] = useState('')

	const loadReports = useCallback(async () => {
		try {
			const { data } = await rescueService.listRequests({
				search: search.trim() || undefined,
				animalType: animal || undefined,
				emergencyLevel: emergency || undefined,
				status: status !== 'all' ? status : undefined,
			})
			setReports(Array.isArray(data) ? data : [])
			setError('')
		} catch (loadError) {
			setError(loadError.response?.data?.message || 'Reports could not be loaded.')
		} finally {
			setLoading(false)
		}
	}, [search, animal, emergency, status])

	useEffect(() => {
		const timer = setTimeout(() => loadReports(), search ? 250 : 0)
		return () => clearTimeout(timer)
	}, [loadReports, search])

	useEffect(() => {
		rescueService
			.listTeams()
			.then(({ data }) => setTeams(Array.isArray(data) ? data : []))
			.catch(() => setTeams([]))
	}, [])

	useSocket({
		'rescue:created': () => loadReports(),
		'rescue:updated': () => loadReports(),
		'rescue:assigned': () => loadReports(),
	})

	async function handleInlineAssign(reportId, teamId) {
		if (!teamId) return
		setBusyId(reportId)
		try {
			const { data } = await rescueService.assignTeam(reportId, teamId)
			setReports((prev) => prev.map((r) => (r.id === reportId ? data : r)))
			toast(`Assigned to ${data.assignedTeamName}.`, 'success')
		} catch (err) {
			toast(err.response?.data?.message || 'Could not assign team.', 'error')
		} finally {
			setBusyId('')
		}
	}

	return (
		<div className="min-h-screen flex flex-col">
			<Navbar />

			<main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
				<div>
					<p className="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-1.5">
						Admin management
					</p>
					<h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink-primary)]">
						All Rescue Reports
					</h1>
				</div>

				<AdminNav />

				{/* Filters */}
				<div className="surface-card rounded-2xl p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
					<div className="relative lg:col-span-2">
						<Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-muted)]" />
						<input
							value={search}
							onChange={(e) => setSearch(e.target.value)}
							placeholder="Search ID, location, reporter, team..."
							className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] pl-10 pr-3.5 py-2.5 text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
						/>
					</div>
					<select
						value={status}
						onChange={(e) => setStatus(e.target.value)}
						className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2.5 text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
					>
						{STATUS_OPTIONS.map((item) => (
							<option key={item} value={item}>{item === 'all' ? 'All statuses' : item}</option>
						))}
					</select>
					<select
						value={animal}
						onChange={(e) => setAnimal(e.target.value)}
						className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2.5 text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
					>
						<option value="">All animals</option>
						{['Dog', 'Cat', 'Bird', 'Cow', 'Other'].map((item) => <option key={item} value={item}>{item}</option>)}
					</select>
					<select
						value={emergency}
						onChange={(e) => setEmergency(e.target.value)}
						className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2.5 text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
					>
						<option value="">All priorities</option>
						{['Low', 'Medium', 'High', 'Critical'].map((item) => <option key={item} value={item}>{item}</option>)}
					</select>
				</div>

				{loading ? (
					<ReportListSkeleton count={5} />
				) : error ? (
					<div role="alert" className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-5 text-sm text-rose-800 dark:text-rose-200">
						{error}
					</div>
				) : reports.length === 0 ? (
					<section className="surface-card rounded-3xl p-12 text-center">
						<h2 className="text-base font-bold text-[var(--ink-primary)]">No reports match these filters</h2>
						<p className="mt-1 text-xs text-[var(--ink-muted)]">Try broadening your search or clearing the filters.</p>
					</section>
				) : (
					<div className="space-y-3">
						{reports.map((report) => (
							<div
								key={report.id}
								className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center gap-4 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors"
							>
								<Link to={`/admin/requests/${report.id}`} className="flex items-center gap-4 min-w-0 flex-1 group">
									{report.imagePath ? (
										<img
											src={getReportImageUrl(report.imagePath)}
											alt={report.animalType}
											className="h-16 w-16 shrink-0 rounded-2xl object-cover border border-[var(--border-subtle)]"
										/>
									) : (
										<span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
											{report.animalType}
										</span>
									)}
									<div className="min-w-0 flex-1 space-y-1">
										<div className="flex flex-wrap items-center gap-2">
											<span className="text-sm font-bold text-[var(--ink-primary)] group-hover:text-emerald-600 transition-colors">
												{report.animalType} rescue
											</span>
											<EmergencyBadge level={report.emergencyLevel} />
											<span className="text-[11px] font-mono text-[var(--ink-muted)]">#{report.id.slice(-6)}</span>
										</div>
										<p className="text-xs text-[var(--ink-secondary)] truncate flex items-center gap-1">
											<MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
											{report.location}
										</p>
										<p className="text-[11px] text-[var(--ink-muted)]">
											{report.reporterName} · {new Date(report.createdAt).toLocaleString()}
										</p>
									</div>
								</Link>

								<div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
									<div className="flex items-center gap-1.5">
										{busyId === report.id && <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />}
										<select
											aria-label={`Assign rescue team to ${report.id}`}
											value={report.assignedTeamId || ''}
											disabled={busyId === report.id}
											onChange={(e) => handleInlineAssign(report.id, e.target.value)}
											className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none max-w-[180px]"
										>
											<option value="">Assign team…</option>
											{teams.map((team) => (
												<option key={team.id} value={team.id}>{team.name}</option>
											))}
										</select>
									</div>
									<StatusBadge status={report.status} />
									<Link
										to={`/admin/requests/${report.id}`}
										className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-soft)] px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors"
									>
										Open <ArrowUpRight className="h-3.5 w-3.5" />
									</Link>
								</div>
							</div>
						))}
					</div>
				)}
			</main>

			<Footer />
		</div>
	)
}
