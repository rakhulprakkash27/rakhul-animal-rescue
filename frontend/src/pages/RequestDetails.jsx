import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { useToast } from '../components/ToastProvider.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { getReportImageUrl } from '../services/imageUrl.js'
import { rescueService } from '../services/rescueService.js'

const rescueStatuses = ['Submitted', 'Pending Verification', 'Verified', 'Alert Sent', 'Team Assigned', 'Accepted', 'Rescue in Progress', 'Rescued', 'Completed', 'Rejected']

function formatDate(value) {
	return value ? new Date(value).toLocaleString() : 'Date unavailable'
}

export default function RequestDetails() {
	const { requestId } = useParams()
	const { user } = useAuth()
	const toast = useToast()
	const [loadedReport, setLoadedReport] = useState({ requestId: '', report: null, error: '' })
	const [isUpdating, setIsUpdating] = useState(false)
	const isRescueUser = user?.role === 'admin' || user?.role === 'rescue'
	const hasLoadedCurrentReport = loadedReport.requestId === requestId
	const report = hasLoadedCurrentReport ? loadedReport.report : null
	const isLoading = !hasLoadedCurrentReport
	const loadError = hasLoadedCurrentReport ? loadedReport.error : ''

	useEffect(() => {
		let active = true
		rescueService.getRequest(requestId)
			.then(({ data }) => {
				if (active) setLoadedReport({ requestId, report: data, error: '' })
			})
			.catch((error) => {
				if (active) {
					setLoadedReport({
						requestId,
						report: null,
						error: error.response?.data?.message || 'This rescue report could not be loaded.',
					})
				}
			})

		return () => { active = false }
	}, [requestId])

	async function handleStatusChange(event) {
		const status = event.target.value
		if (!status || status === report.status) return

		setIsUpdating(true)
		try {
			const { data } = await rescueService.updateStatus(report.id, status)
			setLoadedReport((current) => current.requestId === requestId
				? { ...current, report: data }
				: current)
			toast(`Rescue status updated to “${status}”.`, 'success')
		} catch (error) {
			toast(error.response?.data?.message || 'The rescue status could not be updated.', 'error')
		} finally {
			setIsUpdating(false)
		}
	}

	return (
		<>
			<Navbar />
			<main className="dashboard-page">
				<Link className="back-link" to={isRescueUser ? '/admin' : '/my-reports'}>← Back to {isRescueUser ? 'notifications' : 'My Reports'}</Link>
				{isLoading ? <p className="dashboard-empty">Loading rescue report…</p> : null}
				{!isLoading && loadError ? <div className="dashboard-error" role="alert">{loadError}</div> : null}
				{report && (
					<article className="report-detail-card">
						<div className="report-detail-heading">
							<div><p className="eyebrow"><span className="eyebrow-dot" />Report {report.id}</p><h1>{report.animalType} rescue report</h1></div>
							<StatusBadge status={report.status} />
						</div>
						{report.imagePath
							? <img className="report-detail-image" src={getReportImageUrl(report.imagePath)} alt={`Reported ${report.animalType}`} />
							: null}
						<dl className="report-detail-grid">
							<div><dt>Location</dt><dd>{report.location}</dd></div>
							<div><dt>Submitted</dt><dd>{formatDate(report.createdAt)}</dd></div>
							<div><dt>Condition</dt><dd>{report.description || 'No description provided.'}</dd></div>
							<div><dt>Animal condition</dt><dd>{report.animalCondition || 'Not provided'}</dd></div>
							<div><dt>Emergency level</dt><dd>{report.emergencyLevel || 'Medium'}</dd></div>
							<div><dt>Verification</dt><dd>{report.verificationStatus || 'Verified'}</dd></div>
							<div><dt>Preferred team</dt><dd>{report.preferredTeamName || 'Nearest available team'}</dd></div>
							{report.assignedTeamName ? <div><dt>Assigned team</dt><dd>{report.assignedTeamName}</dd></div> : null}
							<div><dt>Reporter</dt><dd>{report.reporterName}</dd></div>
							<div><dt>Contact phone</dt><dd><a href={`tel:${report.phone}`}>{report.phone}</a></dd></div>
							<div><dt>Reporter email</dt><dd><a href={`mailto:${report.reporterEmail}`}>{report.reporterEmail}</a></dd></div>
						</dl>
						{report.timeline?.length ? (
							<section className="tracking-timeline">
								<h2>Rescue tracking</h2>
								{report.timeline.map((item, index) => (
									<div className="timeline-step" key={`${item.step}-${index}`}><span aria-hidden="true" /><div><strong>{item.step}</strong><small>{formatDate(item.at)}{item.note ? ` · ${item.note}` : ''}</small></div></div>
								))}
							</section>
						) : null}
						{isRescueUser && (
							<label className="status-control">
								Update rescue status
								<select value={report.status} onChange={handleStatusChange} disabled={isUpdating}>
									{rescueStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
								</select>
								{isUpdating ? <small>Saving status…</small> : null}
							</label>
						)}
					</article>
				)}
			</main>
		</>
	)
}
