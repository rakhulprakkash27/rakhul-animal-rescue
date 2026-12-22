import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
	ArrowUpRight,
	CheckCircle2,
	HeartHandshake,
	MapPin,
	Settings,
	ShieldCheck,
	Truck,
} from 'lucide-react'
import Navbar from '../../components/Navbar.jsx'
import Footer from '../../components/Footer.jsx'
import StatusBadge, { EmergencyBadge } from '../../components/StatusBadge.jsx'
import { ReportListSkeleton, StatSkeleton } from '../../components/Skeletons.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useSocket } from '../../hooks/useSocket.js'
import { getReportImageUrl } from '../../services/imageUrl.js'
import { rescueService } from '../../services/rescueService.js'

export default function RescueDashboard() {
	const { user } = useAuth()
	const [team, setTeam] = useState(null)
	const [requests, setRequests] = useState([])
	const [loading, setLoading] = useState(true)

	const loadData = useCallback(async () => {
		try {
			const [teamRes, reqRes] = await Promise.all([
				rescueService.getMyTeam(),
				rescueService.listRequests({ scope: 'open', limit: 10 }),
			])
			setTeam(teamRes.data.team)
			setRequests(Array.isArray(reqRes.data) ? reqRes.data : [])
		} finally {
			setLoading(false)
		}
	}, [])

	useEffect(() => {
		loadData()
	}, [loadData])

	useSocket({
		'rescue:created': () => loadData(),
		'rescue:updated': () => loadData(),
		'rescue:assigned': () => loadData(),
	})

	return (
		<div className="min-h-screen flex flex-col">
			<Navbar />

			<main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
				<div className="flex flex-wrap items-end justify-between gap-4">
					<div>
						<p className="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-1.5">
							Rescue team portal
						</p>
						<h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink-primary)]">
							{team?.name || user?.name}
						</h1>
						<p className="mt-1.5 text-sm text-[var(--ink-muted)] flex items-center gap-2">
							{team ? (
								<>
									<MapPin className="h-3.5 w-3.5 text-emerald-600" />
									{team.area}{team.city ? `, ${team.city}` : ''}
									{team.verified && (
										<span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
											<ShieldCheck className="h-3 w-3" /> Verified
										</span>
									)}
								</>
							) : (
								'Complete your team profile to start receiving targeted rescue dispatches.'
							)}
						</p>
					</div>
					<div className="flex gap-2.5">
						<Link
							to="/rescue/requests"
							className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
						>
							<HeartHandshake className="h-4 w-4" /> Rescue queue
						</Link>
						<Link
							to="/rescue/profile"
							className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-bold text-[var(--ink-primary)] hover:border-emerald-400"
						>
							<Settings className="h-4 w-4" /> Team profile
						</Link>
					</div>
				</div>

				{loading ? (
					<>
						<StatSkeleton count={3} />
						<ReportListSkeleton count={4} />
					</>
				) : (
					<>
						<section className="grid gap-4 sm:grid-cols-3">
							<article className="surface-card rounded-2xl p-5 flex items-start justify-between">
								<div>
									<p className="text-xs font-semibold text-[var(--ink-muted)]">Active cases</p>
									<p className="mt-2 text-3xl font-extrabold text-[var(--ink-primary)]">{team?.stats?.activeCases ?? 0}</p>
								</div>
								<span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
									<Truck className="h-5 w-5" />
								</span>
							</article>
							<article className="surface-card rounded-2xl p-5 flex items-start justify-between">
								<div>
									<p className="text-xs font-semibold text-[var(--ink-muted)]">Animals rescued</p>
									<p className="mt-2 text-3xl font-extrabold text-emerald-600">{team?.stats?.rescuedCases ?? 0}</p>
								</div>
								<span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
									<CheckCircle2 className="h-5 w-5" />
								</span>
							</article>
							<article className="surface-card rounded-2xl p-5 flex items-start justify-between">
								<div>
									<p className="text-xs font-semibold text-[var(--ink-muted)]">Total assigned</p>
									<p className="mt-2 text-3xl font-extrabold text-[var(--ink-primary)]">{team?.stats?.totalAssigned ?? 0}</p>
								</div>
								<span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
									<HeartHandshake className="h-5 w-5" />
								</span>
							</article>
						</section>

						<section className="surface-card rounded-3xl overflow-hidden">
							<div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
								<div>
									<h2 className="text-base font-bold text-[var(--ink-primary)]">Open &amp; assigned requests</h2>
									<p className="text-xs text-[var(--ink-muted)]">Respond quickly to nearby animals in distress</p>
								</div>
								<Link to="/rescue/requests" className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1">
									View all <ArrowUpRight className="h-3.5 w-3.5" />
								</Link>
							</div>
							<div className="divide-y divide-[var(--border-subtle)]">
								{requests.length === 0 ? (
									<p className="p-10 text-center text-xs text-[var(--ink-muted)]">No open rescue requests right now.</p>
								) : (
									requests.map((report) => (
										<Link
											key={report.id}
											to={`/requests/${report.id}`}
											className="flex flex-wrap sm:flex-nowrap items-center gap-4 px-6 py-4 hover:bg-[var(--bg-soft)]/60 transition-colors"
										>
											{report.imagePath ? (
												<img src={getReportImageUrl(report.imagePath)} alt={report.animalType} className="h-14 w-14 rounded-2xl object-cover shrink-0 border border-[var(--border-subtle)]" />
											) : (
												<span className="grid h-14 w-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold place-items-center shrink-0">
													{report.animalType}
												</span>
											)}
											<div className="min-w-0 flex-1 space-y-1">
												<div className="flex items-center gap-2 flex-wrap">
													<p className="text-sm font-bold text-[var(--ink-primary)]">{report.animalType} rescue</p>
													<EmergencyBadge level={report.emergencyLevel} />
												</div>
												<p className="text-xs text-[var(--ink-muted)] truncate">{report.location}</p>
											</div>
											<StatusBadge status={report.status} />
										</Link>
									))
								)}
							</div>
						</section>
					</>
				)}
			</main>

			<Footer />
		</div>
	)
}
