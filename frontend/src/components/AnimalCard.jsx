export default function AnimalCard({ animal }) {
  return <article><h2>{animal?.name || 'Animal report'}</h2><p>{animal?.description || 'Details will appear here.'}</p></article>
}