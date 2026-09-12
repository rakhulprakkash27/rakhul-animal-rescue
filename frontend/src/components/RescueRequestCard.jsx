export default function RescueRequestCard({ request }) {
  return <article><h2>{request?.title || 'Rescue request'}</h2><p>{request?.status || 'Pending review'}</p></article>
}