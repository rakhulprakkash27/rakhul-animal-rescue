import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, HeartHandshake, Loader2, MapPin, Search } from 'lucide-react'
import Navbar from '../../components/Navbar.jsx'
import Footer from '../../components/Footer.jsx'
import StatusBadge, { EmergencyBadge, normalizeStatusKey } from '../../components/StatusBadge.jsx'
import { ReportListSkeleton } from '../../components/Skeletons.jsx'
import { useToast } from '../../components/ToastProvider.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useSocket } from '../../hooks/useSocket.js'
import { getReportImageUrl } from '../../services/imageUrl.js'
import { rescueService } from '../../services/rescueService.js'

export default function RescueRequests() {
	const { user } = useAuth()
	const toast = useToast()
	const [requests, setRequests] = useState([])
	const [loading, setLoading] = useState(true)
	const [scope, setScope] = useState('open')
	const [search, setSearch] = useState('')
	const [busyId, setBusyId] = useState('')

	const loadRequests = useCallback(async () => {
		try {
			const { data } = await rescueService.listRequests({
				scope,
				search: search.trim() || undefined,
			})
			setRequests(Array.isArray(data) ? data : [])
		} finally {
			setLoading(false)
		}
	}, [scope, search])

	useEffect(() => {
		const timer = setTimeout(() => loadRequests(), search ? 250 : 0)
		return () => clearTimeout(timer)
	}, [loadRequests, search])

	useSocket({
		'rescue:created': () => loadRequests(),
		'rescue:updated': () => loadRequests(),
		'rescue:assigned': () => loadRequests(),
	})

	async function handleAccept(reportId) {
		setBusyId(reportId)
		try {
			await rescueService.acceptRequest(reportId, user?.teamId || undefined)
			toast('Rescue accepted! Open the report to update progress.', 'success')
			await loadRequests()
		} catch (err) {
			toast(err.response?.data?.message || 'Could not accept request.', 'error')
		} finally {
			setBusyId('')
		}
	}

	return (
		<div className="min-h-screen flex flex-col">
			<Navbar />

			<main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
				<Link to="/rescue" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-emerald-600">
					<ArrowLeft className="h-4 w-4" /> Back to rescue hub
				</Link>

				<div className="flex flex-wrap items-end justify-between gap-4">
					<div>
						<h1 className="text-3xl font-extrabold tracking-tight text-[var(--ink-primary)]">Rescue Requests Queue</h1>
						<p className="mt-1 text-sm text-[var(--ink-muted)]">Accept unassigned emergencies or manage your team&apos;s active cases.</p>
					</div>
					<div className="flex gap-1.5 p-1 rounded-xl surface-card">
						{[
							{ id: 'open', label: 'Open & Assigned' },
							{ id: 'assigned', label: 'My Team' },
							{ id: 'all', label: 'All Cases' },
						].map((tab) => (
							<button
								key={tab.id}
								type="button"
								onClick={() => setScope(tab.id)}
								className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer transition-all ${
									scope === tab.id ? 'bg-emerald-600 text-white' : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-soft)]'
								}`}
							>
								{tab.label}
							</button>
						))}
					</div>
				</div>

				<div className="surface-card rounded-2xl p-3">
					<div className="relative">
						<Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-muted)]" />
						<input
							value={search}
							onChange={(e) => setSearch(e.target.value)}
							placeholder="Search by location, animal type, or description..."
							className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] pl-10 pr-4 py-2.5 text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
						/>
					</div>
				</div>

				{loading ? (
					<ReportListSkeleton count={4} />
				) : requests.length === 0 ? (
					<div className="surface-card rounded-3xl p-12 text-center">
						<p className="text-sm font-bold text-[var(--ink-primary)]">No requests in this queue</p>
						<p className="mt-1 text-xs text-[var(--ink-muted)]">New alerts will appear automatically in real time.</p>
					</div>
				) : (
					<div className="space-y-3">
						{requests.map((report) => {
							const isPending = normalizeStatusKey(report.status) === 'pending'
							return (
								<div key={report.id} className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
									<Link to={`/requests/${report.id}`} className="flex items-center gap-4 min-w-0 flex-1">
										{report.imagePath ? (
											<img src={getReportImageUrl(report.imagePath)} alt={report.animalType} className="h-16 w-16 rounded-2xl object-cover shrink-0 border border-[var(--border-subtle)]" />
										) : (
											<span className="grid h-16 w-16 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold place-items-center shrink-0">
												{report.animalType}
											</span>
										)}
										<div className="min-w-0 flex-1 space-y-1">
											<div className="flex items-center gap-2 flex-wrap">
												<span className="text-sm font-bold text-[var(--ink-primary)]">{report.animalType} rescue</span>
												<EmergencyBadge level={report.emergencyLevel} />
											</div>
											<p className="text-xs text-[var(--ink-secondary)] truncate flex items-center gap-1">
												<MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
												{report.location}
											</p>
											<p className="text-[11px] text-[var(--ink-muted)]">
												{report.assignedTeamName ? `Team: ${report.assignedTeamName}` : 'Unassigned'} · {new Date(report.createdAt).toLocaleString()}
											</p>
										</div>
									</Link>

									<div className="flex items-center gap-2.5 sm:justify-end">
										<StatusBadge status={report.status} />
										{isPending && !report.assignedTeamId && (
											<button
												type="button"
												disabled={busyId === report.id}
												onClick={() => handleAccept(report.id)}
												className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
											>
												{busyId === report.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <HeartHandshake className="h-3.5 w-3.5" />}
												Accept
											</button>
										)}
										<Link to={`/requests/${report.id}`} className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-soft)] px-3 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
											Open <ArrowUpRight className="h-3.5 w-3.5" />
										</Link>
									</div>
								</div>
							)
						})}
					</div>
				)}
			</main>

			<Footer />
		</div>
	)
}
