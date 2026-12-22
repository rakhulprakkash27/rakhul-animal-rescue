import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Loader2, Save, ShieldCheck } from 'lucide-react'
import Navbar from '../../components/Navbar.jsx'
import Footer from '../../components/Footer.jsx'
import { useToast } from '../../components/ToastProvider.jsx'
import { rescueService } from '../../services/rescueService.js'

export default function RescueProfile() {
	const toast = useToast()
	const [loading, setLoading] = useState(true)
	const [saving, setSaving] = useState(false)
	const [verified, setVerified] = useState(false)
	const [form, setForm] = useState({
		name: '',
		area: '',
		city: '',
		phone: '',
		email: '',
		description: '',
		specialties: 'Dog, Cat',
		available: true,
		responseRadiusKm: 15,
	})

	useEffect(() => {
		rescueService
			.getMyTeam()
			.then(({ data }) => {
				if (data.team) {
					setVerified(Boolean(data.team.verified))
					setForm({
						name: data.team.name || '',
						area: data.team.area || '',
						city: data.team.city || '',
						phone: data.team.phone || '',
						email: data.team.email || '',
						description: data.team.description || '',
						specialties: Array.isArray(data.team.specialties) ? data.team.specialties.join(', ') : '',
						available: Boolean(data.team.available),
						responseRadiusKm: data.team.responseRadiusKm || 15,
					})
				}
			})
			.finally(() => setLoading(false))
	}, [])

	async function handleSave(event) {
		event.preventDefault()
		setSaving(true)
		try {
			await rescueService.updateMyTeam({
				...form,
				specialties: form.specialties.split(',').map((s) => s.trim()).filter(Boolean),
				responseRadiusKm: Number(form.responseRadiusKm) || 15,
			})
			toast('Rescue team profile saved!', 'success')
		} catch (err) {
			toast(err.response?.data?.message || 'Could not save profile.', 'error')
		} finally {
			setSaving(false)
		}
	}

	return (
		<div className="min-h-screen flex flex-col">
			<Navbar />

			<main className="flex-1 mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
				<Link to="/rescue" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-emerald-600">
					<ArrowLeft className="h-4 w-4" /> Back to rescue hub
				</Link>

				<div className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
					<div className="flex items-start justify-between gap-4">
						<div>
							<h1 className="text-2xl font-extrabold text-[var(--ink-primary)]">Rescue Team Profile</h1>
							<p className="text-xs text-[var(--ink-muted)] mt-1">Keep your contact info, area, and availability up to date.</p>
						</div>
						{verified && (
							<span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
								<ShieldCheck className="h-3.5 w-3.5" /> Verified
							</span>
						)}
					</div>

					{loading ? (
						<div className="space-y-3">
							<div className="skeleton h-11 rounded-xl" />
							<div className="skeleton h-11 rounded-xl" />
							<div className="skeleton h-24 rounded-xl" />
						</div>
					) : (
						<form onSubmit={handleSave} className="space-y-4">
							<div>
								<label className="block text-xs font-bold mb-1.5">Team name *</label>
								<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm" />
							</div>
							<div className="grid sm:grid-cols-2 gap-4">
								<div>
									<label className="block text-xs font-bold mb-1.5">Service area *</label>
									<input required value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm" />
								</div>
								<div>
									<label className="block text-xs font-bold mb-1.5">City</label>
									<input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm" />
								</div>
							</div>
							<div className="grid sm:grid-cols-2 gap-4">
								<div>
									<label className="block text-xs font-bold mb-1.5">Hotline phone</label>
									<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm" />
								</div>
								<div>
									<label className="block text-xs font-bold mb-1.5">Dispatch email</label>
									<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm" />
								</div>
							</div>
							<div className="grid sm:grid-cols-2 gap-4">
								<div>
									<label className="block text-xs font-bold mb-1.5">Animal specialties (comma-separated)</label>
									<input value={form.specialties} onChange={(e) => setForm({ ...form, specialties: e.target.value })} placeholder="Dog, Cat, Bird" className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm" />
								</div>
								<div>
									<label className="block text-xs font-bold mb-1.5">Response radius (km)</label>
									<input type="number" min={1} max={200} value={form.responseRadiusKm} onChange={(e) => setForm({ ...form, responseRadiusKm: e.target.value })} className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm" />
								</div>
							</div>
							<div>
								<label className="block text-xs font-bold mb-1.5">About your team</label>
								<textarea rows={3} maxLength={1000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm" />
							</div>
							<label className="flex items-center gap-2.5 text-sm font-semibold cursor-pointer pt-1">
								<input type="checkbox" checked={form.available} onChange={(e) => setForm({ ...form, available: e.target.checked })} className="accent-emerald-600 h-4 w-4" />
								Currently available to accept rescue dispatches
							</label>
							<button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer">
								{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
								Save profile
							</button>
						</form>
					)}
				</div>
			</main>

			<Footer />
		</div>
	)
}
