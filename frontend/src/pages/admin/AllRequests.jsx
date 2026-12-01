import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../../components/Navbar.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { rescueService } from '../../services/rescueService.js'

export default function AllRequests() {
	const [reports, setReports] = useState([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState('')
	const [search, setSearch] = useState('')
	const [animal, setAnimal] = useState('')
	const [emergency, setEmergency] = useState('')

	useEffect(() => {
		rescueService.listRequests()
			.then(({ data }) => setReports(data))
			.catch((loadError) => setError(loadError.response?.data?.message || 'Reports could not be loaded.'))
			.finally(() => setLoading(false))
	}, [])

	const filtered = useMemo(() => reports.filter((report) => {
		const matchesSearch = !search || report.id.toLowerCase().includes(search.toLowerCase()) || report.location.toLowerCase().includes(search.toLowerCase())
		const matchesAnimal = !animal || report.animalType === animal
		const matchesEmergency = !emergency || report.emergencyLevel === emergency
		return matchesSearch && matchesAnimal && matchesEmergency
	}), [reports, search, animal, emergency])

	return (
		<>
			<Navbar />
			<main className="dashboard-page">
				<div className="dashboard-heading"><div><p className="eyebrow"><span className="eyebrow-dot" />Rescue reports</p><h1>All Rescue Reports</h1></div></div>
				<div className="report-filters">
					<label>Search<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Request ID or location" /></label>
					<label>Animal type<select value={animal} onChange={(event) => setAnimal(event.target.value)}><option value="">All animals</option>{['Dog','Cat','Bird','Cow','Other'].map((item) => <option key={item}>{item}</option>)}</select></label>
					<label>Emergency<select value={emergency} onChange={(event) => setEmergency(event.target.value)}><option value="">All levels</option>{['Low','Medium','High','Critical'].map((item) => <option key={item}>{item}</option>)}</select></label>
				</div>
				{loading ? <p className="dashboard-empty">Loading reports…</p> : null}
				{error ? <div className="dashboard-error" role="alert">{error}</div> : null}
				{!loading && !error && filtered.length === 0 ? <section className="dashboard-empty-card"><h2>No reports match these filters</h2></section> : null}
				<div className="report-list">
					{filtered.map((report) => (
						<Link className="report-list-item" key={report.id} to={`/admin/requests/${report.id}`}>
							<span className="report-list-type">{report.animalType?.slice(0, 3)}</span>
							<span className="report-list-description"><strong>{report.location}</strong><small>{report.id} · {report.emergencyLevel || 'Emergency level unavailable'} · {new Date(report.createdAt).toLocaleString()}</small></span>
							<StatusBadge status={report.status} />
						</Link>
					))}
				</div>
			</main>
		</>
	)
}
