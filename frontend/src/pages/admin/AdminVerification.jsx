import { useCallback, useEffect, useState } from 'react'
import Navbar from '../../components/Navbar.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useToast } from '../../components/ToastProvider.jsx'
import { getReportImageUrl } from '../../services/imageUrl.js'
import { rescueService } from '../../services/rescueService.js'

export default function AdminVerification() {
	const toast = useToast()
	const [reports, setReports] = useState([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState('')

	const load = useCallback(async () => {
		try {
			const { data } = await rescueService.listVerificationReports()
			setReports(data)
			setError('')
		} catch (loadError) {
			setError(loadError.response?.data?.message || 'Verification reports could not be loaded.')
		} finally {
			setLoading(false)
		}
	}, [])

	useEffect(() => { load() }, [load])

	async function decide(reportId, action) {
		const reason = action === 'approve'
			? window.prompt('Optional approval note:', '') || ''
			: action === 'reject'
				? window.prompt('Rejection reason:', '')
				: window.prompt('What additional information is required?', '')
		if (reason === null) return
		if (action !== 'approve' && !reason.trim()) {
			toast('A reason is required.', 'error')
			return
		}
		try {
			if (action === 'approve') await rescueService.approveVerification(reportId, reason)
			if (action === 'reject') await rescueService.rejectVerification(reportId, reason)
			if (action === 'info') await rescueService.requestVerificationInfo(reportId, reason)
			toast(action === 'approve' ? 'Report approved.' : action === 'reject' ? 'Report rejected.' : 'Information requested.', 'success')
			await load()
		} catch (requestError) {
			toast(requestError.response?.data?.message || 'The verification decision could not be saved.', 'error')
		}
	}

	return (
		<>
			<Navbar />
			<main className="dashboard-page">
				<div className="dashboard-heading">
					<div><p className="eyebrow"><span className="eyebrow-dot" />Admin review</p><h1>Pending Verification</h1><p>Review suspicious or duplicate-image reports before rescue alerts are sent.</p></div>
				</div>
				{loading ? <p className="dashboard-empty">Loading verification reports…</p> : null}
				{error ? <div className="dashboard-error" role="alert">{error}</div> : null}
				{!loading && !error && reports.length === 0 ? <section className="dashboard-empty-card"><h2>No reports awaiting verification</h2></section> : null}
				<div className="verification-grid">
					{reports.map((report) => (
						<article className="verification-card" key={report.id}>
							{report.imagePath ? <img src={getReportImageUrl(report.imagePath)} alt={`Report ${report.id}`} /> : null}
							<div className="verification-copy">
								<div className="verification-heading"><div><p className="eyebrow">Report {report.id}</p><h2>{report.animalType}</h2></div><StatusBadge status={report.verificationStatus} /></div>
								<dl className="report-detail-grid">
									<div><dt>Condition</dt><dd>{report.animalCondition || 'Not provided'}</dd></div>
									<div><dt>Emergency</dt><dd>{report.emergencyLevel}</dd></div>
									<div><dt>Location</dt><dd>{report.location}</dd></div>
									<div><dt>Contact</dt><dd>{report.phone}</dd></div>
								</dl>
								<p className="verification-reason">{report.verificationReason}</p>
								{report.duplicateMatchId ? <p className="verification-reason">Exact duplicate match confirmed{report.duplicateSimilarity ? ` (${report.duplicateSimilarity}% image match)` : ''}.</p> : null}
								<div className="verification-actions">
									<button className="button button-primary" type="button" onClick={() => decide(report.id, 'approve')}>Approve Report</button>
									<button className="button button-secondary" type="button" onClick={() => decide(report.id, 'reject')}>Reject</button>
									<button className="text-button" type="button" onClick={() => decide(report.id, 'info')}>Request Information</button>
								</div>
							</div>
						</article>
					))}
				</div>
			</main>
		</>
	)
}
