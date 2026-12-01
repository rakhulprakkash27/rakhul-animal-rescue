import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { rescueService } from '../services/rescueService.js'

function formatDate(value) {
	return value ? new Date(value).toLocaleString() : 'Date unavailable'
}

export default function MyRequests() {
	const [reports, setReports] = useState([])
	const [isLoading, setIsLoading] = useState(true)
	const [loadError, setLoadError] = useState('')
	const loadReports = useCallback(async () => {
		try {
			const { data } = await rescueService.listMyRequests()
			setReports(data)
			setLoadError('')
		} catch (error) {
			setLoadError(error.response?.data?.message || 'Your reports could not be loaded.')
		} finally {
			setIsLoading(false)
		}
	}, [])

	useEffect(() => {
		loadReports()
		const timer = setInterval(loadReports, 30000)
		return () => clearInterval(timer)
	}, [loadReports])

	return (
		<>
			<Navbar />
			<main className="dashboard-page">
				<div className="dashboard-heading">
					<div>
						<p className="eyebrow"><span className="eyebrow-dot" />Your rescue activity</p>
						<h1>My Reports</h1>
						<p>Follow the status of each animal rescue report you submitted.</p>
					</div>
					<Link className="button button-primary" to="/report">＋ New report</Link>
				</div>
				{isLoading ? <p className="dashboard-empty">Loading your reports…</p> : null}
				{!isLoading && loadError
					? <div className="dashboard-error" role="alert">{loadError}<button className="text-button" type="button" onClick={() => { setIsLoading(true); loadReports() }}>Try again</button></div>
					: null}
				{!isLoading && !loadError && reports.length === 0
					? <section className="dashboard-empty-card"><h2>No reports yet</h2><p>When you report an animal in need, its rescue progress will show up here.</p><Link className="button button-primary" to="/report">Submit a report</Link></section>
					: null}
				{!loadError && reports.length > 0 && (
					<div className="report-list">
						{reports.map((report) => (
							<Link className="report-list-item" key={report.id} to={`/requests/${report.id}`}>
								<span className="report-list-type">{report.animalType}</span>
								<span className="report-list-description">
									<strong>{report.location}</strong>
									<small>Submitted {formatDate(report.createdAt)}</small>
								</span>
								<StatusBadge status={report.status} />
								<span aria-hidden="true" className="report-list-arrow">↗</span>
							</Link>
						))}
					</div>
				)}
			</main>
		</>
	)
}
