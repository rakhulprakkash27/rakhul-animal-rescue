import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { rescueService } from '../services/rescueService.js'

export default function UserDashboard() {
	const [data, setData] = useState({ total: 0, pending: 0, completed: 0, active: 0, recentReports: [] })
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState('')

	useEffect(() => {
		rescueService.getMyDashboard()
			.then(({ data: next }) => { setData(next); setError('') })
			.catch((loadError) => setError(loadError.response?.data?.message || 'Your dashboard could not be loaded.'))
			.finally(() => setLoading(false))
	}, [])

	return (
		<>
			<Navbar />
			<main className="dashboard-page">
				<div className="dashboard-heading">
					<div><p className="eyebrow"><span className="eyebrow-dot" />User dashboard</p><h1>Rescue overview</h1><p>Track the animals you have reported and their current progress.</p></div>
					<Link className="button button-primary" to="/report">＋ Report an animal</Link>
				</div>
				{loading ? <p className="dashboard-empty">Loading your rescue activity…</p> : null}
				{error ? <div className="dashboard-error" role="alert">{error}</div> : null}
				{!loading && !error && (
					<>
						<section className="stats-grid" aria-label="Your rescue statistics">
							<article><span>Total reports</span><strong>{data.total}</strong></article>
							<article><span>Pending verification</span><strong>{data.pending}</strong></article>
							<article><span>Active rescues</span><strong>{data.active}</strong></article>
							<article><span>Completed</span><strong>{data.completed}</strong></article>
						</section>
						<section className="recent-reports">
							<div className="notification-panel-heading"><div><h2>Recent reports</h2><p>Your latest rescue submissions</p></div><Link className="text-button" to="/my-reports">View all</Link></div>
							{data.recentReports.length === 0
								? <p className="dashboard-empty">No rescue reports submitted yet.</p>
								: data.recentReports.map((report) => (
									<Link className="report-list-item" key={report.id} to={`/requests/${report.id}`}>
										<span className="report-list-type">{report.animalType?.slice(0, 3)}</span>
										<span className="report-list-description"><strong>{report.location}</strong><small>{new Date(report.createdAt).toLocaleString()}</small></span>
										<StatusBadge status={report.status} />
									</Link>
								))}
						</section>
					</>
				)}
			</main>
		</>
	)
}
