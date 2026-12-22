import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, Info, Loader2, ShieldAlert, XCircle } from 'lucide-react'
import AdminNav from '../../components/AdminNav.jsx'
import Navbar from '../../components/Navbar.jsx'
import Footer from '../../components/Footer.jsx'
import Modal from '../../components/Modal.jsx'
import StatusBadge, { EmergencyBadge } from '../../components/StatusBadge.jsx'
import { ReportListSkeleton } from '../../components/Skeletons.jsx'
import { useToast } from '../../components/ToastProvider.jsx'
import { getReportImageUrl } from '../../services/imageUrl.js'
import { rescueService } from '../../services/rescueService.js'

export default function AdminVerification() {
	const toast = useToast()
	const [reports, setReports] = useState([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState('')
	const [modalState, setModalState] = useState({ open: false, action: '', reportId: '', note: '' })
	const [submitting, setSubmitting] = useState(false)

	const load = useCallback(async () => {
		try {
			const { data } = await rescueService.listVerificationReports()
			setReports(Array.isArray(data) ? data : [])
			setError('')
		} catch (loadError) {
			setError(loadError.response?.data?.message || 'Verification reports could not be loaded.')
		} finally {
			setLoading(false)
		}
	}, [])

	useEffect(() => {
		load()
	}, [load])

	function openDecisionModal(reportId, action) {
		setModalState({ open: true, action, reportId, note: '' })
	}

	async function submitDecision(event) {
		event.preventDefault()
		const { action, reportId, note } = modalState
		if (action !== 'approve' && !note.trim()) {
			toast('Please enter a reason or message.', 'error')
			return
		}
		setSubmitting(true)
		try {
			if (action === 'approve') await rescueService.approveVerification(reportId, note.trim())
			if (action === 'reject') await rescueService.rejectVerification(reportId, note.trim())
			if (action === 'info') await rescueService.requestVerificationInfo(reportId, note.trim())
			toast(
				action === 'approve' ? 'Report approved and queued.' : action === 'reject' ? 'Report rejected.' : 'Information requested from reporter.',
				'success',
			)
			setModalState({ open: false, action: '', reportId: '', note: '' })
			await load()
		} catch (requestError) {
			toast(requestError.response?.data?.message || 'The verification decision could not be saved.', 'error')
		} finally {
			setSubmitting(false)
		}
	}

	const modalMeta = {
		approve: { title: 'Approve rescue report', desc: 'Confirm this image is legitimate and queue the report for rescue teams.', label: 'Optional approval note', cta: 'Approve Report' },
		reject: { title: 'Reject rescue report', desc: 'Explain why this report cannot be verified. The reporter will be notified.', label: 'Rejection reason *', cta: 'Reject Report' },
		info: { title: 'Request more information', desc: 'Ask the reporter for clearer details or photos.', label: 'Message to reporter *', cta: 'Send Request' },
	}[modalState.action] || { title: '', desc: '', label: '', cta: 'Submit' }

	return (
		<div className="min-h-screen flex flex-col">
			<Navbar />

			<main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
				<div>
					<p className="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-1.5">
						Admin review queue
					</p>
					<h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink-primary)]">
						Pending Verification
					</h1>
					<p className="mt-1.5 text-sm text-[var(--ink-muted)]">
						Review flagged or duplicate-image uploads before dispatching rescue teams.
					</p>
				</div>

				<AdminNav />

				{loading ? (
					<ReportListSkeleton count={3} />
				) : error ? (
					<div role="alert" className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-5 text-sm text-rose-800 dark:text-rose-200">
						{error}
					</div>
				) : reports.length === 0 ? (
					<section className="surface-card rounded-3xl p-12 text-center space-y-3">
						<span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600">
							<CheckCircle2 className="h-7 w-7" />
						</span>
						<h2 className="text-lg font-bold text-[var(--ink-primary)]">All caught up!</h2>
						<p className="text-xs text-[var(--ink-muted)]">No reports are waiting for verification right now.</p>
					</section>
				) : (
					<div className="grid gap-5">
						{reports.map((report) => (
							<article key={report.id} className="surface-card rounded-3xl overflow-hidden grid md:grid-cols-12">
								{report.imagePath ? (
									<div className="md:col-span-4 bg-[var(--bg-soft)] min-h-[240px]">
										<img
											src={getReportImageUrl(report.imagePath)}
											alt={`Report ${report.id}`}
											className="h-full w-full object-cover"
										/>
									</div>
								) : null}
								<div className={`${report.imagePath ? 'md:col-span-8' : 'md:col-span-12'} p-6 space-y-4`}>
									<div className="flex flex-wrap items-start justify-between gap-3">
										<div>
											<p className="font-mono text-[11px] text-[var(--ink-muted)]">#{report.id}</p>
											<h2 className="text-xl font-extrabold text-[var(--ink-primary)]">{report.animalType}</h2>
										</div>
										<div className="flex items-center gap-2">
											<EmergencyBadge level={report.emergencyLevel} />
											<StatusBadge status={report.verificationStatus} />
										</div>
									</div>

									<dl className="grid sm:grid-cols-2 gap-3 text-xs">
										<div><dt className="text-[var(--ink-muted)]">Condition</dt><dd className="font-semibold text-[var(--ink-primary)]">{report.animalCondition || 'Injured'}</dd></div>
										<div><dt className="text-[var(--ink-muted)]">Contact</dt><dd className="font-semibold text-[var(--ink-primary)]">{report.phone}</dd></div>
										<div className="sm:col-span-2"><dt className="text-[var(--ink-muted)]">Location</dt><dd className="font-semibold text-[var(--ink-primary)]">{report.location}</dd></div>
									</dl>

									<div className="rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 p-3.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
										<ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
										<div>
											<p className="font-semibold">{report.verificationReason}</p>
											{report.duplicateMatchId && (
												<p className="mt-1 opacity-85">
													Duplicate match confirmed ({report.duplicateSimilarity || 100}% identical image hash).
												</p>
											)}
										</div>
									</div>

									<div className="flex flex-wrap gap-2.5 pt-1">
										<button
											type="button"
											onClick={() => openDecisionModal(report.id, 'approve')}
											className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
										>
											<CheckCircle2 className="h-3.5 w-3.5" /> Approve
										</button>
										<button
											type="button"
											onClick={() => openDecisionModal(report.id, 'reject')}
											className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-4 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 cursor-pointer"
										>
											<XCircle className="h-3.5 w-3.5" /> Reject
										</button>
										<button
											type="button"
											onClick={() => openDecisionModal(report.id, 'info')}
											className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-bold text-[var(--ink-primary)] hover:border-emerald-400 cursor-pointer"
										>
											<Info className="h-3.5 w-3.5 text-emerald-600" /> Request info
										</button>
									</div>
								</div>
							</article>
						))}
					</div>
				)}
			</main>

			<Modal
				isOpen={modalState.open}
				onClose={() => setModalState({ open: false, action: '', reportId: '', note: '' })}
				title={modalMeta.title}
				description={modalMeta.desc}
			>
				<form onSubmit={submitDecision} className="space-y-4">
					<div>
						<label className="block text-xs font-bold text-[var(--ink-primary)] mb-1.5">{modalMeta.label}</label>
						<textarea
							rows={3}
							required={modalState.action !== 'approve'}
							maxLength={500}
							value={modalState.note}
							onChange={(e) => setModalState((prev) => ({ ...prev, note: e.target.value }))}
							placeholder="Write your note here..."
							className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
						/>
					</div>
					<div className="flex justify-end gap-2">
						<button
							type="button"
							onClick={() => setModalState({ open: false, action: '', reportId: '', note: '' })}
							className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-bold text-[var(--ink-secondary)] cursor-pointer"
						>
							Cancel
						</button>
						<button
							type="submit"
							disabled={submitting}
							className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-60 ${
								modalState.action === 'reject' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'
							}`}
						>
							{submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
							{modalMeta.cta}
						</button>
					</div>
				</form>
			</Modal>

			<Footer />
		</div>
	)
}
