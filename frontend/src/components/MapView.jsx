import L from 'leaflet'
import { useEffect, useRef } from 'react'
import { ExternalLink, MapPin } from 'lucide-react'

function createPin() {
	return L.divIcon({
		className: 'custom-rescue-pin',
		html: `<div style="width:30px;height:30px;background:#059669;border:3px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 6px 14px rgba(6,78,59,.35);display:flex;align-items:center;justify-content:center;"><div style="width:9px;height:9px;background:#fff;border-radius:50%;transform:rotate(45deg);"></div></div>`,
		iconSize: [30, 30],
		iconAnchor: [15, 30],
		popupAnchor: [0, -30],
	})
}

export default function MapView({ coordinates, label = 'Reported location', height = 'h-64' }) {
	const containerRef = useRef(null)
	const mapRef = useRef(null)

	useEffect(() => {
		if (!coordinates || coordinates.lat == null || coordinates.lng == null || !containerRef.current) return

		if (mapRef.current) {
			mapRef.current.remove()
			mapRef.current = null
		}

		const map = L.map(containerRef.current, {
			center: [coordinates.lat, coordinates.lng],
			zoom: 15,
			scrollWheelZoom: false,
		})

		L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
			attribution: '&copy; OpenStreetMap contributors',
			maxZoom: 19,
		}).addTo(map)

		L.marker([coordinates.lat, coordinates.lng], { icon: createPin() })
			.addTo(map)
			.bindPopup(`<strong>${label.replace(/</g, '&lt;')}</strong>`)

		mapRef.current = map
		setTimeout(() => map.invalidateSize(), 100)

		return () => {
			map.remove()
			mapRef.current = null
		}
	}, [coordinates, label])

	if (!coordinates || coordinates.lat == null || coordinates.lng == null) {
		const mapsSearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(label)}`
		return (
			<div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-soft)] p-5 flex flex-wrap items-center justify-between gap-3">
				<div className="flex items-center gap-3">
					<span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
						<MapPin className="h-5 w-5" />
					</span>
					<div>
						<p className="text-sm font-semibold text-[var(--ink-primary)]">No GPS coordinates pinned</p>
						<p className="text-xs text-[var(--ink-muted)]">{label}</p>
					</div>
				</div>
				<a
					href={mapsSearchUrl}
					target="_blank"
					rel="noopener noreferrer"
					className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:border-emerald-400 transition-colors"
				>
					Search on Google Maps <ExternalLink className="h-3.5 w-3.5" />
				</a>
			</div>
		)
	}

	const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${coordinates.lat},${coordinates.lng}`

	return (
		<div className="space-y-2.5">
			<div
				ref={containerRef}
				className={`${height} w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)]`}
			/>
			<div className="flex flex-wrap items-center justify-between gap-2 text-xs">
				<span className="text-[var(--ink-muted)]">
					GPS: <strong className="text-[var(--ink-primary)]">{coordinates.lat.toFixed(5)}, {coordinates.lng.toFixed(5)}</strong>
				</span>
				<a
					href={directionsUrl}
					target="_blank"
					rel="noopener noreferrer"
					className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
				>
					Open directions in Google Maps <ExternalLink className="h-3.5 w-3.5" />
				</a>
			</div>
		</div>
	)
}
