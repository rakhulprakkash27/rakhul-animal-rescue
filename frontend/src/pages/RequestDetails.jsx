import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
	ArrowLeft,
	CheckCircle2,
	Clock,
	HeartHandshake,
	Loader2,
	Mail,
	MapPin,
	Phone,
	ShieldCheck,
	Truck,
	User,
} from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import MapView from '../components/MapView.jsx'
import StatusBadge, { EmergencyBadge, normalizeStatusKey } from '../components/StatusBadge.jsx'
import { DetailSkeleton } from '../components/Skeletons.jsx'
import { useToast } from '../components/ToastProvider.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useSocket } from '../hooks/useSocket.js'
import { getReportImageUrl } from '../services/imageUrl.js'
import { rescueService } from '../services/rescueService.js'

const STEPPER = [
	{ key: 'pending', label: 'Pending', icon: Clock },
	{ key: 'accepted', label: 'Accepted', icon: ShieldCheck },
	{ key: 'in-progress', label: 'In Progress', icon: Truck },
	{ key: 'rescued', label: 'Rescued', icon: CheckCircle2 },
]

const STATUS_OPTIONS = ['Pending', 'Accepted', 'In Progress', 'Rescued', 'Rejected']

function formatDate(value) {
	return value ? new Date(value).toLocaleString() : 'Date unavailable'
}

export default function RequestDetails() {
	const { requestId } = useParams()
	const { user } = useAuth()
	const toast = useToast()

	const [report, setReport] = useState(null)
	const [isLoading, setIsLoading] = useState(true)
	const [loadError, setLoadError] = useState('')
	const [teams, setTeams] = useState([])
	const [selectedTeamId, setSelectedTeamId] = useState('')
	const [nextStatus, setNextStatus] = useState('')
	const [statusNote, setStatusNote] = useState('')
	const [isUpdating, setIsUpdating] = useState(false)
	const [isAssigning, setIsAssigning] = useState(false)
	const [isAccepting, setIsAccepting] = useState(false)

	const isAdmin = user?.role === 'admin'
	const isRescue = user?.role === 'rescue'
	const canManage = isAdmin || isRescue

	const loadReport = useCallback(async () => {
		try {
			const { data } = await rescueService.getRequest(requestId)
			setReport(data)
			setNextStatus(data.status)
			setSelectedTeamId(data.assignedTeamId || '')
			setLoadError('')
		} catch (error) {
			setLoadError(error.response?.data?.message || 'This rescue report could not be loaded.')
		} finally {
			setIsLoading(false)
		}
	}, [requestId])

	useEffect(() => {
		setIsLoading(true)
		loadReport()
		if (isAdmin) {
			rescueService
				.listTeams()
				.then(({ data }) => setTeams(Array.isArray(data) ? data : []))
				.catch(() => setTeams([]))
		}
	}, [loadReport, isAdmin])

	useSocket({
		'rescue:updated': (payload) => {
			if (payload?.id === requestId) loadReport()
		},
		'rescue:assigned': (payload) => {
			if (payload?.id === requestId) loadReport()
		},
	})

	async function handleStatusUpdate(event) {
		event.preventDefault()
		if (!nextStatus || isUpdating) return
		setIsUpdating(true)
		try {
			const { data } = await rescueService.updateStatus(report.id, {
				status: nextStatus,
				note: statusNote.trim(),
			})
			setReport(data)
			setStatusNote('')
			toast(`Status updated to "${nextStatus}".`, 'success')
		} catch (error) {
			toast(error.response?.data?.message || 'Could not update status.', 'error')
		} finally {
			setIsUpdating(false)
		}
	}

	async function handleAssignTeam(event) {
		event.preventDefault()
		if (!selectedTeamId || isAssigning) return
		setIsAssigning(true)
		try {
			const { data } = await rescueService.assignTeam(report.id, selectedTeamId)
			setReport(data)
			setNextStatus(data.status)
			toast(`Assigned to ${data.assignedTeamName}.`, 'success')
		} catch (error) {
			toast(error.response?.data?.message || 'Could not assign team.', 'error')
		} finally {
			setIsAssigning(false)
		}
	}

	async function handleAcceptRequest() {
		if (isAccepting) return
		setIsAccepting(true)
		try {
			const { data } = await rescueService.acceptRequest(report.id, user?.teamId || undefined)
			setReport(data)
			setNextStatus(data.status)
			toast('Rescue request accepted! The reporter has been notified.', 'success')
		} catch (error) {
			toast(error.response?.data?.message || 'Could not accept this request.', 'error')
		} finally {
			setIsAccepting(false)
		}
	}

	const backTo = isAdmin ? '/admin/requests' : isRescue ? '/rescue/requests' : '/my-reports'
	const backLabel = isAdmin ? 'Back to all reports' : isRescue ? 'Back to rescue queue' : 'Back to my reports'

	const normalizedKey = normalizeStatusKey(report?.status)
	const activeStepIndex = STEPPER.findIndex((s) => s.key === normalizedKey)

	return (
		<div className="min-h-screen flex flex-col">
			<Navbar />

			<main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
				<Link
					to={backTo}
					className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-emerald-600 transition-colors"
				>
					<ArrowLeft className="h-4 w-4" /> {backLabel}
				</Link>

				{isLoading ? (
					<DetailSkeleton />
				) : loadError ? (
					<div role="alert" className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-6 text-sm text-rose-800 dark:text-rose-200">
						{loadError}
					</div>
				) : report ? (
					<div className="space-y-6">
						{/* Header + Photo Card */}
						<article className="surface-card rounded-3xl overflow-hidden shadow-sm">
							<div className="p-6 sm:p-8 border-b border-[var(--border-subtle)] flex flex-wrap items-start justify-between gap-4">
								<div className="space-y-1.5">
									<div className="flex flex-wrap items-center gap-2">
										<span className="font-mono text-xs text-[var(--ink-muted)]">Report #{report.id}</span>
										<EmergencyBadge level={report.emergencyLevel} />
									</div>
									<h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink-primary)]">
										{report.animalType} rescue report
									</h1>
									<p className="text-xs text-[var(--ink-muted)] flex items-center gap-1.5">
										<MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
										{report.location}
									</p>
								</div>
								<StatusBadge status={report.status} className="text-sm px-3.5 py-1.5" />
							</div>

							{/* Status Progression Stepper */}
							{normalizedKey !== 'rejected' && (
								<div className="px-6 sm:px-8 py-5 bg-[var(--bg-soft)]/50 border-b border-[var(--border-subtle)]">
									<div className="grid grid-cols-4 gap-2 sm:gap-4">
										{STEPPER.map((step, index) => {
											const Icon = step.icon
											const reached = activeStepIndex >= index
											const current = activeStepIndex === index
											return (
												<div key={step.key} className="flex flex-col items-center text-center gap-1.5">
													<span
														className={`grid h-10 w-10 place-items-center rounded-2xl transition-all ${
															reached
																? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
																: 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink-muted)]'
														} ${current ? 'ring-4 ring-emerald-500/20' : ''}`}
													>
														<Icon className="h-4 w-4" />
													</span>
													<span className={`text-[11px] font-bold ${reached ? 'text-emerald-700 dark:text-emerald-300' : 'text-[var(--ink-muted)]'}`}>
														{step.label}
													</span>
												</div>
											)
										})}
									</div>
								</div>
							)}

							{report.imagePath && (
								<div className="bg-[var(--bg-soft)] flex items-center justify-center">
									<img
										src={getReportImageUrl(report.imagePath)}
										alt={`Reported ${report.animalType}`}
										className="w-full max-h-[460px] object-contain"
									/>
								</div>
							)}

							<div className="p-6 sm:p-8 grid gap-8 lg:grid-cols-12">
								{/* Details column */}
								<div className="lg:col-span-7 space-y-6">
									<div>
										<h2 className="text-sm font-bold text-[var(--ink-primary)] mb-2">Condition description</h2>
										<p className="text-sm text-[var(--ink-secondary)] leading-relaxed rounded-2xl bg-[var(--bg-page)] border border-[var(--border-subtle)] p-4">
											{report.description || 'No additional description provided by the reporter.'}
										</p>
									</div>

									<div>
										<h2 className="text-sm font-bold text-[var(--ink-primary)] mb-2">Location map</h2>
										<MapView coordinates={report.coordinates} label={report.location} />
									</div>
								</div>

								{/* Metadata & Actions column */}
								<div className="lg:col-span-5 space-y-5">
									<div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-5 space-y-3.5 text-xs">
										<h2 className="text-sm font-bold text-[var(--ink-primary)]">Report details</h2>
										<dl className="space-y-2.5">
											<div className="flex justify-between gap-3">
												<dt className="text-[var(--ink-muted)]">Condition</dt>
												<dd className="font-semibold text-[var(--ink-primary)]">{report.animalCondition || 'Injured'}</dd>
											</div>
											<div className="flex justify-between gap-3">
												<dt className="text-[var(--ink-muted)]">Verification</dt>
												<dd className="font-semibold text-[var(--ink-primary)]">{report.verificationStatus || 'Verified'}</dd>
											</div>
											<div className="flex justify-between gap-3">
												<dt className="text-[var(--ink-muted)]">Preferred team</dt>
												<dd className="font-semibold text-[var(--ink-primary)] text-right">{report.preferredTeamName || 'Nearest available'}</dd>
											</div>
											<div className="flex justify-between gap-3">
												<dt className="text-[var(--ink-muted)]">Assigned team</dt>
												<dd className="font-bold text-emerald-700 dark:text-emerald-400 text-right">
													{report.assignedTeamName || 'Not yet assigned'}
												</dd>
											</div>
											<div className="flex justify-between gap-3">
												<dt className="text-[var(--ink-muted)]">Submitted</dt>
												<dd className="font-semibold text-[var(--ink-primary)] text-right">{formatDate(report.createdAt)}</dd>
											</div>
										</dl>

										<div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
											<p className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Reporter contact</p>
											<p className="flex items-center gap-2 text-[var(--ink-primary)] font-semibold">
												<User className="h-3.5 w-3.5 text-emerald-600" /> {report.reporterName}
											</p>
											<a href={`tel:${report.phone}`} className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 hover:underline font-medium">
												<Phone className="h-3.5 w-3.5" /> {report.phone}
											</a>
											<a href={`mailto:${report.reporterEmail}`} className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 hover:underline font-medium break-all">
												<Mail className="h-3.5 w-3.5 shrink-0" /> {report.reporterEmail}
											</a>
										</div>
									</div>

									{/* Rescue team quick accept */}
									{isRescue && normalizedKey === 'pending' && (
										<button
											type="button"
											onClick={handleAcceptRequest}
											disabled={isAccepting}
											className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 disabled:opacity-60 transition-colors cursor-pointer"
										>
											{isAccepting ? <Loader2 className="h-4 w-4 animate-spin" /> : <HeartHandshake className="h-4 w-4" />}
											{isAccepting ? 'Accepting…' : 'Accept this rescue'}
										</button>
									)}

									{/* Admin assign team */}
									{isAdmin && (
										<form onSubmit={handleAssignTeam} className="rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/25 p-5 space-y-3">
											<h3 className="text-sm font-bold text-[var(--ink-primary)]">Assign rescue team</h3>
											<select
												value={selectedTeamId}
												onChange={(e) => setSelectedTeamId(e.target.value)}
												className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs font-medium text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
											>
												<option value="">Select a registered team</option>
												{teams.map((team) => (
													<option key={team.id} value={team.id}>
														{team.name} · {team.area} {team.available ? '' : '(Unavailable)'}
													</option>
												))}
											</select>
											<button
												type="submit"
												disabled={!selectedTeamId || isAssigning}
												className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
											>
												{isAssigning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
												{isAssigning ? 'Assigning…' : 'Assign team'}
											</button>
										</form>
									)}

									{/* Status update form for admin/rescue */}
									{canManage && (
										<form onSubmit={handleStatusUpdate} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
											<h3 className="text-sm font-bold text-[var(--ink-primary)]">Update rescue status</h3>
											<select
												value={nextStatus}
												onChange={(e) => setNextStatus(e.target.value)}
												className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2.5 text-xs font-medium text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
											>
												{STATUS_OPTIONS.map((status) => (
													<option key={status} value={status}>{status}</option>
												))}
											</select>
											<input
												type="text"
												value={statusNote}
												onChange={(e) => setStatusNote(e.target.value)}
												placeholder="Optional progress note for the reporter..."
												maxLength={400}
												className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-emerald-500 focus:outline-none"
											/>
											<button
												type="submit"
												disabled={isUpdating || !nextStatus}
												className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0f2920] dark:bg-emerald-600 py-2.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
											>
												{isUpdating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
												{isUpdating ? 'Saving…' : 'Save status update'}
											</button>
										</form>
									)}
								</div>
							</div>
						</article>

						{/* Timeline Audit Log */}
						{report.timeline?.length > 0 && (
							<section className="surface-card rounded-3xl p-6 sm:p-8">
								<h2 className="text-base font-bold text-[var(--ink-primary)] mb-5">Rescue activity timeline</h2>
								<ol className="relative border-l-2 border-emerald-200 dark:border-emerald-900 ml-2.5 space-y-5">
									{report.timeline.map((item, index) => (
										<li key={`${item.step}-${index}`} className="ml-6 relative">
											<span className="absolute -left-[31px] top-1 h-3.5 w-3.5 rounded-full bg-emerald-600 ring-4 ring-[var(--bg-surface)]" />
											<p className="text-sm font-bold text-[var(--ink-primary)]">{item.step}</p>
											{item.note && <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">{item.note}</p>}
											<p className="mt-1 text-[11px] text-[var(--ink-muted)]">
												{formatDate(item.at)}
												{item.byName ? ` · ${item.byName}` : ''}
											</p>
										</li>
									))}
								</ol>
							</section>
						)}
					</div>
				) : null}
			</main>

			<Footer />
		</div>
	)
}
