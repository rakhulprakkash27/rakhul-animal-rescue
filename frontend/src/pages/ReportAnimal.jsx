import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
	AlertTriangle,
	ArrowLeft,
	ArrowUpRight,
	CheckCircle2,
	Loader2,
	Phone,
	ShieldCheck,
	WifiOff,
} from 'lucide-react'
import ImageUploader from '../components/ImageUploader.jsx'
import LocationPicker from '../components/LocationPicker.jsx'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import { useToast } from '../components/ToastProvider.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useOnlineStatus } from '../hooks/useOnlineStatus.js'
import { rescueService } from '../services/rescueService.js'

const ANIMAL_TYPES = ['Dog', 'Cat', 'Bird', 'Cow', 'Other']
const CONDITIONS = ['Injured', 'Critical', 'Sick', 'Trapped', 'Abandoned', 'Stray', 'Other']
const EMERGENCY_LEVELS = [
	{ value: 'Low', desc: 'Non-urgent care', color: 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40' },
	{ value: 'Medium', desc: 'Needs attention today', color: 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40' },
	{ value: 'High', desc: 'Urgent medical help', color: 'border-orange-300 dark:border-orange-800 bg-orange-50/70 dark:bg-orange-950/40' },
	{ value: 'Critical', desc: 'Life-threatening', color: 'border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/40' },
]

function getErrorMessage(error) {
	return error.response?.data?.message || 'We could not submit your report. Please check your connection and try again.'
}

export default function ReportAnimal() {
	const { user } = useAuth()
	const isOnline = useOnlineStatus()
	const toast = useToast()

	const [teams, setTeams] = useState([])
	const [imageFile, setImageFile] = useState(null)
	const [imagePreview, setImagePreview] = useState('')
	const [animalType, setAnimalType] = useState('Dog')
	const [animalCondition, setAnimalCondition] = useState('Injured')
	const [emergencyLevel, setEmergencyLevel] = useState('Medium')
	const [phone, setPhone] = useState(user?.phone || '')
	const [location, setLocation] = useState('')
	const [coordinates, setCoordinates] = useState(null)
	const [description, setDescription] = useState('')
	const [preferredTeamId, setPreferredTeamId] = useState('')
	const [submittedReport, setSubmittedReport] = useState(null)
	const [isSubmitting, setIsSubmitting] = useState(false)
	const idempotencyKey = useRef(crypto.randomUUID())

	useEffect(() => {
		rescueService
			.listTeams(coordinates ? { lat: coordinates.lat, lng: coordinates.lng } : undefined)
			.then(({ data }) => setTeams(Array.isArray(data) ? data : []))
			.catch(() => setTeams([]))
	}, [coordinates?.lat, coordinates?.lng])

	useEffect(() => () => {
		if (imagePreview) URL.revokeObjectURL(imagePreview)
	}, [imagePreview])

	function bumpKey() {
		idempotencyKey.current = crypto.randomUUID()
	}

	function handleFileSelect(file) {
		if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
			toast('Choose a JPG, PNG, or WebP image.', 'error')
			return
		}
		if (file.size > 10 * 1024 * 1024) {
			toast('Animal images must be 10 MB or smaller.', 'error')
			return
		}
		if (imagePreview) URL.revokeObjectURL(imagePreview)
		setImageFile(file)
		setImagePreview(URL.createObjectURL(file))
		bumpKey()
	}

	function handleClearImage() {
		if (imagePreview) URL.revokeObjectURL(imagePreview)
		setImageFile(null)
		setImagePreview('')
		bumpKey()
	}

	async function handleSubmit(event) {
		event.preventDefault()
		if (isSubmitting) return

		// Strict offline guard: NEVER fake success when offline
		if (!isOnline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
			toast('You are offline. Reconnect to the internet before submitting your rescue report.', 'error')
			return
		}

		if (!location.trim()) {
			toast('Please enter or pin the animal location.', 'error')
			return
		}
		if (!phone.trim()) {
			toast('Please provide a contact phone number.', 'error')
			return
		}

		setIsSubmitting(true)
		try {
			const formData = new FormData()
			formData.append('animalType', animalType)
			formData.append('animalCondition', animalCondition)
			formData.append('emergencyLevel', emergencyLevel)
			formData.append('phone', phone.trim())
			formData.append('location', location.trim())
			formData.append('description', description.trim())
			formData.append('preferredTeamId', preferredTeamId)
			if (coordinates) {
				formData.append('coordinates', JSON.stringify(coordinates))
			}
			if (imageFile) {
				formData.append('image', imageFile)
			}

			const { data } = await rescueService.createRequest(formData, idempotencyKey.current)
			if (!data?.report?.id) {
				throw new Error('Server did not confirm receipt of the rescue report.')
			}
			setSubmittedReport(data.report)

			toast(
				data.report.verificationStatus === 'Verified'
					? `Report submitted! Tracking ID: ${data.report.id}`
					: `Report ${data.report.id} is pending image review.`,
				data.report.verificationStatus === 'Verified' ? 'success' : 'warning',
			)

			if (
				data.notifications &&
				data.notifications.email?.user === 'failed'
			) {
				toast('Report saved! Email delivery could not be completed, but rescue teams are alerted in-app.', 'warning')
			}
		} catch (error) {
			toast(getErrorMessage(error), 'error')
		} finally {
			setIsSubmitting(false)
		}
	}

	return (
		<div className="min-h-screen flex flex-col">
			<Navbar />

			<main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
				<Link
					to="/"
					className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-emerald-600 transition-colors"
				>
					<ArrowLeft className="h-4 w-4" /> Back home
				</Link>

				<div className="mt-6 mb-8 max-w-2xl">
					<p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-2">
						<span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
						Emergency &amp; rescue report
					</p>
					<h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[var(--ink-primary)] leading-tight">
						Tell us about an animal{' '}
						<span className="font-serif-accent italic font-semibold text-emerald-600 dark:text-emerald-400">
							in need.
						</span>
					</h1>
					<p className="mt-2.5 text-sm text-[var(--ink-muted)]">
						Share clear details, a photo, and GPS location so nearby rescue teams can respond quickly.
					</p>
				</div>

				{submittedReport ? (
					<motion.section
						initial={{ opacity: 0, scale: 0.97 }}
						animate={{ opacity: 1, scale: 1 }}
						role="status"
						className="surface-card rounded-3xl p-8 sm:p-10 max-w-xl shadow-xl shadow-emerald-950/5"
					>
						<span className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/25 mb-6">
							<CheckCircle2 className="h-8 w-8" />
						</span>
						<h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--ink-primary)]">
							Thank you for speaking up.
						</h2>
						<p className="mt-2 text-sm text-[var(--ink-secondary)] leading-relaxed">
							Your rescue report has been saved and coordinators have been notified in real time.
						</p>
						<div className="mt-5 rounded-2xl bg-[var(--bg-soft)] border border-[var(--border-subtle)] p-4 space-y-1.5 text-xs">
							<p><span className="text-[var(--ink-muted)]">Report ID:</span> <strong className="font-mono text-[var(--ink-primary)]">{submittedReport.id}</strong></p>
							<p><span className="text-[var(--ink-muted)]">Status:</span> <strong className="text-emerald-700 dark:text-emerald-400">{submittedReport.status}</strong></p>
							<p><span className="text-[var(--ink-muted)]">Location:</span> <strong className="text-[var(--ink-primary)]">{submittedReport.location}</strong></p>
						</div>

						{submittedReport.verificationStatus !== 'Verified' && (
							<div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 p-3.5 text-xs text-amber-800 dark:text-amber-200">
								<AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
								<span>This photo matched a previous upload, so an admin will quickly verify it before dispatching teams.</span>
							</div>
						)}

						<div className="mt-7 flex flex-wrap gap-3">
							<Link
								to={`/requests/${submittedReport.id}`}
								className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-xs sm:text-sm font-bold text-white hover:bg-emerald-700 transition-colors"
							>
								Track this report <ArrowUpRight className="h-4 w-4" />
							</Link>
							<Link
								to="/my-reports"
								className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3 text-xs sm:text-sm font-semibold text-[var(--ink-primary)] hover:border-emerald-400 transition-colors"
							>
								View my reports
							</Link>
						</div>
					</motion.section>
				) : (
					<form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12 items-start">
						{/* Left column: photo + description + location */}
						<div className="lg:col-span-7 space-y-6 surface-card rounded-3xl p-6 sm:p-8 shadow-sm">
							<div>
								<label className="block text-sm font-bold text-[var(--ink-primary)] mb-2">
									Animal photo <span className="text-xs font-normal text-[var(--ink-muted)]">(Optional · helps teams prepare)</span>
								</label>
								<ImageUploader
									previewUrl={imagePreview}
									onFileSelect={handleFileSelect}
									onClear={handleClearImage}
								/>
							</div>

							<div>
								<label className="block text-sm font-bold text-[var(--ink-primary)] mb-2">
									Where is the animal? *
								</label>
								<LocationPicker
									required
									value={location}
									coordinates={coordinates}
									onChange={(val) => {
										setLocation(val)
										bumpKey()
									}}
									onCoordinatesChange={(coords) => {
										setCoordinates(coords)
										bumpKey()
									}}
								/>
							</div>

							<div>
								<label htmlFor="report-desc" className="block text-sm font-bold text-[var(--ink-primary)] mb-2">
									Describe the situation <span className="text-xs font-normal text-[var(--ink-muted)]">(Optional)</span>
								</label>
								<textarea
									id="report-desc"
									rows={4}
									maxLength={2000}
									value={description}
									onChange={(e) => {
										setDescription(e.target.value)
										bumpKey()
									}}
									placeholder="Describe injuries, behavior, landmarks, traffic danger, or anything else that helps rescuers spot the animal..."
									className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-emerald-500 focus:outline-none focus:ring-3 focus:ring-emerald-500/15 resize-y"
								/>
							</div>
						</div>

						{/* Right column: classifications & submit */}
						<div className="lg:col-span-5 space-y-5 surface-card rounded-3xl p-6 sm:p-8 shadow-sm">
							<div>
								<p className="text-sm font-bold text-[var(--ink-primary)] mb-2.5">Animal type *</p>
								<div className="flex flex-wrap gap-2">
									{ANIMAL_TYPES.map((type) => (
										<button
											key={type}
											type="button"
											onClick={() => {
												setAnimalType(type)
												bumpKey()
											}}
											className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
												animalType === type
													? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
													: 'border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--ink-secondary)] hover:border-emerald-400'
											}`}
										>
											{type}
										</button>
									))}
								</div>
							</div>

							<div>
								<label htmlFor="report-condition" className="block text-sm font-bold text-[var(--ink-primary)] mb-2">
									Condition *
								</label>
								<select
									id="report-condition"
									required
									value={animalCondition}
									onChange={(e) => {
										setAnimalCondition(e.target.value)
										bumpKey()
									}}
									className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-3 text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
								>
									{CONDITIONS.map((item) => (
										<option key={item} value={item}>{item}</option>
									))}
								</select>
							</div>

							<div>
								<p className="text-sm font-bold text-[var(--ink-primary)] mb-2.5">Emergency priority *</p>
								<div className="grid grid-cols-2 gap-2">
									{EMERGENCY_LEVELS.map((lvl) => (
										<button
											key={lvl.value}
											type="button"
											onClick={() => {
												setEmergencyLevel(lvl.value)
												bumpKey()
											}}
											className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
												emergencyLevel === lvl.value
													? `${lvl.color} ring-2 ring-emerald-500/40`
													: 'border-[var(--border-subtle)] bg-[var(--bg-page)] hover:border-emerald-300'
											}`}
										>
											<p className="text-xs font-bold text-[var(--ink-primary)]">{lvl.value}</p>
											<p className="text-[10px] text-[var(--ink-muted)] mt-0.5">{lvl.desc}</p>
										</button>
									))}
								</div>
							</div>

							<div>
								<label htmlFor="report-phone" className="block text-sm font-bold text-[var(--ink-primary)] mb-2">
									Your phone number *
								</label>
								<div className="relative">
									<Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-muted)]" />
									<input
										id="report-phone"
										required
										type="tel"
										maxLength={40}
										value={phone}
										onChange={(e) => {
											setPhone(e.target.value)
											bumpKey()
										}}
										placeholder="+91 98765 43210"
										className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] pl-10 pr-4 py-3 text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none focus:ring-3 focus:ring-emerald-500/15"
									/>
								</div>
							</div>

							<div>
								<label htmlFor="report-team" className="block text-sm font-bold text-[var(--ink-primary)] mb-2">
									Preferred rescue team <span className="text-xs font-normal text-[var(--ink-muted)]">(Optional)</span>
								</label>
								<select
									id="report-team"
									value={preferredTeamId}
									onChange={(e) => {
										setPreferredTeamId(e.target.value)
										bumpKey()
									}}
									className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-3 text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
								>
									<option value="">Nearest available team</option>
									{teams.map((team) => (
										<option key={team.id} value={team.id}>
											{team.name} · {team.area}
											{team.distanceKm != null ? ` (${team.distanceKm} km away)` : ''}
										</option>
									))}
								</select>
							</div>

							{!isOnline && (
								<div role="alert" className="flex items-start gap-2.5 rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 p-3.5 text-xs font-medium text-amber-900 dark:text-amber-200">
									<WifiOff className="h-4 w-4 shrink-0 mt-0.5" />
									<span>You are currently offline. Your draft is safe here — reconnect to send this alert to rescue teams.</span>
								</div>
							)}

							<button
								type="submit"
								disabled={isSubmitting || !isOnline}
								className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-4 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer"
							>
								{isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : !isOnline ? <WifiOff className="h-4 w-4" /> : null}
								{isSubmitting
									? 'Sending rescue alert…'
									: !isOnline
										? 'Offline — waiting for connection'
										: 'Send rescue alert'}
								{!isSubmitting && isOnline && <ArrowUpRight className="h-4 w-4" />}
							</button>

							<p className="flex items-start gap-2 text-[11px] text-[var(--ink-muted)] leading-relaxed">
								<ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
								Your phone number and location are shared only with authorized rescue teams and coordinators handling this case.
							</p>
						</div>
					</form>
				)}
			</main>

			<Footer />
		</div>
	)
}
