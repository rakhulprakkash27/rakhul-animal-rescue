export default function StatusBadge({ status = 'pending' }) {
  return <span data-status={status}>{status}</span>
}