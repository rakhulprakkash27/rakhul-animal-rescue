export default function StatusBadge({ status = 'Submitted' }) {
	const statusClass = status.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
	return <span className="status-badge" data-status={statusClass}>{status}</span>
}
