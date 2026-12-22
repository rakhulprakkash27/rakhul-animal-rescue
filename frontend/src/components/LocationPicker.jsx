import L from 'leaflet'
import { useEffect, useRef, useState } from 'react'
import { Crosshair, Loader2, MapPin, Search, X } from 'lucide-react'

function createEmeraldPin() {
	return L.divIcon({
		className: 'custom-rescue-pin',
		html: `<div style="width:32px;height:32px;background:#059669;border:3px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 6px 16px rgba(6,78,59,.35);display:flex;align-items:center;justify-content:center;"><div style="width:10px;height:10px;background:#fff;border-radius:50%;transform:rotate(45deg);"></div></div>`,
		iconSize: [32, 32],
		iconAnchor: [16, 32],
		popupAnchor: [0, -32],
	})
}

const DEFAULT_CENTER = [19.076, 72.8777] // Mumbai fallback before user pins/locates

export default function LocationPicker({
	value = '',
	coordinates = null,
	onChange,
	onCoordinatesChange,
	required = false,
}) {
	const mapContainerRef = useRef(null)
	const mapRef = useRef(null)
	const markerRef = useRef(null)
	const [showMap, setShowMap] = useState(false)
	const [locating, setLocating] = useState(false)
	const [searching, setSearching] = useState(false)
	const [geoError, setGeoError] = useState('')
	const [searchResults, setSearchResults] = useState([])

	// Reverse geocode lat/lng using OpenStreetMap Nominatim (no key required)
	async function reverseGeocode(lat, lng) {
		try {
			const response = await fetch(
				`https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=17`,
				{ headers: { Accept: 'application/json' } },
			)
			if (!response.ok) return null
			const data = await response.json()
			return data.display_name || null
		} catch {
			return null
		}
	}

	async function applyPoint(lat, lng, updateAddress = true) {
		const rounded = { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) }
		onCoordinatesChange?.(rounded)
		if (updateAddress) {
			const address = await reverseGeocode(rounded.lat, rounded.lng)
			if (address) {
				onChange?.(address)
			} else if (!value) {
				onChange?.(`GPS: ${rounded.lat}, ${rounded.lng}`)
			}
		}
	}

	// Initialize / update Leaflet map when visible
	useEffect(() => {
		if (!showMap || !mapContainerRef.current) return

		if (!mapRef.current) {
			const startLat = coordinates?.lat ?? DEFAULT_CENTER[0]
			const startLng = coordinates?.lng ?? DEFAULT_CENTER[1]
			const map = L.map(mapContainerRef.current, {
				center: [startLat, startLng],
				zoom: coordinates ? 15 : 12,
				zoomControl: true,
			})

			L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
				attribution: '&copy; OpenStreetMap contributors',
				maxZoom: 19,
			}).addTo(map)

			map.on('click', (event) => {
				const { lat, lng } = event.latlng
				if (markerRef.current) {
					markerRef.current.setLatLng([lat, lng])
				} else {
					markerRef.current = L.marker([lat, lng], {
						icon: createEmeraldPin(),
						draggable: true,
					}).addTo(map)
					markerRef.current.on('dragend', () => {
						const pos = markerRef.current.getLatLng()
						applyPoint(pos.lat, pos.lng, true)
					})
				}
				applyPoint(lat, lng, true)
			})

			mapRef.current = map
			if (coordinates?.lat != null && coordinates?.lng != null) {
				markerRef.current = L.marker([coordinates.lat, coordinates.lng], {
					icon: createEmeraldPin(),
					draggable: true,
				}).addTo(map)
				markerRef.current.on('dragend', () => {
					const pos = markerRef.current.getLatLng()
					applyPoint(pos.lat, pos.lng, true)
				})
			}

			setTimeout(() => map.invalidateSize(), 120)
		} else if (coordinates?.lat != null && coordinates?.lng != null) {
			mapRef.current.setView([coordinates.lat, coordinates.lng], Math.max(mapRef.current.getZoom(), 14))
			if (markerRef.current) {
				markerRef.current.setLatLng([coordinates.lat, coordinates.lng])
			} else {
				markerRef.current = L.marker([coordinates.lat, coordinates.lng], {
					icon: createEmeraldPin(),
					draggable: true,
				}).addTo(mapRef.current)
				markerRef.current.on('dragend', () => {
					const pos = markerRef.current.getLatLng()
					applyPoint(pos.lat, pos.lng, true)
				})
			}
		}

		return undefined
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [showMap, coordinates?.lat, coordinates?.lng])

	// Clean up Leaflet instance on unmount
	useEffect(() => () => {
		if (mapRef.current) {
			mapRef.current.remove()
			mapRef.current = null
			markerRef.current = null
		}
	}, [])

	function handleUseGPS() {
		if (!navigator.geolocation) {
			setGeoError('GPS location is not supported by this browser. Enter the address or pin on the map.')
			return
		}
		setLocating(true)
		setGeoError('')
		navigator.geolocation.getCurrentPosition(
			async (position) => {
				const { latitude, longitude } = position.coords
				setShowMap(true)
				await applyPoint(latitude, longitude, true)
				setLocating(false)
			},
			(error) => {
				setLocating(false)
				if (error.code === error.PERMISSION_DENIED) {
					setGeoError('Location permission denied. Please allow location access or pick a spot on the map.')
				} else {
					setGeoError('Unable to capture GPS coordinates. Try searching or pinning the location on the map.')
				}
			},
			{ enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
		)
	}

	async function handleAddressSearch() {
		const query = value.trim()
		if (query.length < 3) return
		setSearching(true)
		setGeoError('')
		try {
			const response = await fetch(
				`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=4`,
				{ headers: { Accept: 'application/json' } },
			)
			if (!response.ok) throw new Error('Search failed')
			const results = await response.json()
			setSearchResults(Array.isArray(results) ? results : [])
			if (!results?.length) setGeoError('No matching locations found. Try a broader street or area name.')
		} catch {
			setGeoError('Location search is temporarily unavailable. Use GPS or type the landmark manually.')
		} finally {
			setSearching(false)
		}
	}

	function selectResult(result) {
		const lat = Number(result.lat)
		const lng = Number(result.lon)
		onChange?.(result.display_name)
		onCoordinatesChange?.({ lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) })
		setSearchResults([])
		setShowMap(true)
	}

	return (
		<div className="space-y-2.5">
			<div className="relative flex gap-2">
				<div className="relative flex-1">
					<MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600 dark:text-emerald-400 pointer-events-none" />
					<input
						required={required}
						type="text"
						name="location"
						value={value}
						onChange={(e) => {
							onChange?.(e.target.value)
							setSearchResults([])
						}}
						placeholder="Street, landmark, area, or city"
						maxLength={500}
						className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-10 pr-3.5 py-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-emerald-500 focus:outline-none focus:ring-3 focus:ring-emerald-500/15 transition-shadow"
					/>
				</div>
				<button
					type="button"
					onClick={handleAddressSearch}
					disabled={searching || value.trim().length < 3}
					title="Search address"
					className="inline-flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-[var(--ink-secondary)] hover:border-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 disabled:opacity-45 transition-colors cursor-pointer"
				>
					{searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
				</button>
			</div>

			{searchResults.length > 0 && (
				<div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-lg overflow-hidden divide-y divide-[var(--border-subtle)]">
					{searchResults.map((item) => (
						<button
							key={item.place_id}
							type="button"
							onClick={() => selectResult(item)}
							className="w-full flex items-start gap-2.5 px-3.5 py-2.5 text-left text-xs hover:bg-[var(--bg-soft)] transition-colors cursor-pointer"
						>
							<MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-600" />
							<span className="text-[var(--ink-primary)] leading-snug">{item.display_name}</span>
						</button>
					))}
				</div>
			)}

			<div className="flex flex-wrap items-center gap-2">
				<button
					type="button"
					onClick={handleUseGPS}
					disabled={locating}
					className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors cursor-pointer disabled:opacity-60"
				>
					{locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Crosshair className="h-3.5 w-3.5" />}
					{locating ? 'Capturing GPS…' : 'Use my GPS location'}
				</button>
				<button
					type="button"
					onClick={() => setShowMap((open) => !open)}
					className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-secondary)] hover:border-emerald-300 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer"
				>
					<MapPin className="h-3.5 w-3.5" />
					{showMap ? 'Hide map' : 'Pin on map'}
				</button>
				{coordinates && (
					<span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600/10 px-2.5 py-1 text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
						GPS pinned: {coordinates.lat.toFixed(4)}, {coordinates.lng.toFixed(4)}
						<button
							type="button"
							onClick={() => onCoordinatesChange?.(null)}
							aria-label="Clear GPS coordinates"
							className="hover:text-rose-600 cursor-pointer"
						>
							<X className="h-3 w-3" />
						</button>
					</span>
				)}
			</div>

			{geoError && <p className="text-xs font-medium text-amber-700 dark:text-amber-300">{geoError}</p>}

			{showMap && (
				<div className="space-y-1.5">
					<div
						ref={mapContainerRef}
						className="h-64 w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)] shadow-inner"
					/>
					<p className="text-[11px] text-[var(--ink-muted)]">
						Click anywhere on the map (or drag the pin) to set the exact animal location.
					</p>
				</div>
			)}
		</div>
	)
}
