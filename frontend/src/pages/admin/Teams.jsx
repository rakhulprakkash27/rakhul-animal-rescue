import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, HeartHandshake, Loader2, MapPin, Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import AdminNav from '../../components/AdminNav.jsx'
import Navbar from '../../components/Navbar.jsx'
import Footer from '../../components/Footer.jsx'
import Modal from '../../components/Modal.jsx'
import { ReportListSkeleton } from '../../components/Skeletons.jsx'
import { useToast } from '../../components/ToastProvider.jsx'
import { rescueService } from '../../services/rescueService.js'

const EMPTY_FORM = {
	name: '',
	area: '',
	city: '',
	phone: '',
	email: '',
	description: '',
	specialties: 'Dog, Cat',
	available: true,
	verified: true,
}

export default function Teams() {
	const toast = useToast()
	const [teams, setTeams] = useState([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState('')
	const [modalOpen, setModalOpen] = useState(false)
	const [editingId, setEditingId] = useState('')
	const [form, setForm] = useState(EMPTY_FORM)
	const [saving, setSaving] = useState(false)

	const loadTeams = useCallback(async () => {
		try {
			const { data } = await rescueService.listAdminTeams()
			setTeams(Array.isArray(data) ? data : [])
			setError('')
		} catch (err) {
			setError(err.response?.data?.message || 'Could not load rescue teams.')
		} finally {
			setLoading(false)
		}
	}, [])

	useEffect(() => {
		loadTeams()
	}, [loadTeams])

	function openCreate() {
		setEditingId('')
		setForm(EMPTY_FORM)
		setModalOpen(true)
	}

	function openEdit(team) {
		setEditingId(team.id)
		setForm({
			name: team.name || '',
			area: team.area || '',
			city: team.city || '',
			phone: team.phone || '',
			email: team.email || '',
			description: team.description || '',
			specialties: Array.isArray(team.specialties) ? team.specialties.join(', ') : '',
			available: Boolean(team.available),
			verified: Boolean(team.verified),
		})
		setModalOpen(true)
	}

	async function handleSave(event) {
		event.preventDefault()
		setSaving(true)
		try {
			const payload = {
				...form,
				specialties: form.specialties
					.split(',')
					.map((s) => s.trim())
					.filter(Boolean),
			}
			if (editingId) {
				await rescueService.updateTeam(editingId, payload)
				toast('Rescue team updated.', 'success')
			} else {
				await rescueService.createTeam(payload)
				toast('Rescue team created.', 'success')
			}
			setModalOpen(false)
			await loadTeams()
		} catch (err) {
			toast(err.response?.data?.message || 'Could not save rescue team.', 'error')
		} finally {
			setSaving(false)
		}
	}

	async function toggleFlag(team, field) {
		try {
			await rescueService.updateTeam(team.id, { [field]: !team[field] })
			toast(`${team.name} updated.`, 'success')
			await loadTeams()
		} catch (err) {
			toast(err.response?.data?.message || 'Update failed.', 'error')
		}
	}

	async function handleDelete(team) {
		try {
			await rescueService.deleteTeam(team.id)
			toast(`${team.name} removed.`, 'success')
			await loadTeams()
		} catch (err) {
			toast(err.response?.data?.message || 'Could not delete team.', 'error')
		}
	}

	return (
		<div className="min-h-screen flex flex-col">
			<Navbar />

			<main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
				<div className="flex flex-wrap items-end justify-between gap-4">
					<div>
						<p className="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-1.5">
							Admin management
						</p>
						<h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink-primary)]">
							Rescue Teams
						</h1>
						<p className="mt-1.5 text-sm text-[var(--ink-muted)]">
							Create, verify, and manage availability for registered rescue squads.
						</p>
					</div>
					<button
						type="button"
						onClick={openCreate}
						className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 cursor-pointer"
					>
						<Plus className="h-4 w-4" /> Add rescue team
					</button>
				</div>

				<AdminNav />

				{loading ? (
					<ReportListSkeleton count={4} />
				) : error ? (
					<div role="alert" className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-5 text-sm text-rose-800 dark:text-rose-200">
						{error}
					</div>
				) : teams.length === 0 ? (
					<section className="surface-card rounded-3xl p-12 text-center space-y-3">
						<span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[var(--bg-soft)] text-emerald-600">
							<HeartHandshake className="h-7 w-7" />
						</span>
						<h2 className="text-lg font-bold text-[var(--ink-primary)]">No rescue teams yet</h2>
						<p className="text-xs text-[var(--ink-muted)]">Add your first verified rescue team to start assigning reports.</p>
						<button
							type="button"
							onClick={openCreate}
							className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
						>
							<Plus className="h-4 w-4" /> Add team
						</button>
					</section>
				) : (
					<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
						{teams.map((team) => (
							<article key={team.id} className="surface-card rounded-3xl p-6 flex flex-col justify-between gap-4">
								<div className="space-y-3">
									<div className="flex items-start justify-between gap-2">
										<div className="flex items-center gap-3 min-w-0">
											<span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-extrabold">
												{team.name.charAt(0)}
											</span>
											<div className="min-w-0">
												<h2 className="text-base font-bold text-[var(--ink-primary)] truncate">{team.name}</h2>
												<p className="text-xs text-[var(--ink-muted)] flex items-center gap-1 truncate">
													<MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
													{team.area}{team.city ? `, ${team.city}` : ''}
												</p>
											</div>
										</div>
									</div>

									{team.description && <p className="text-xs text-[var(--ink-secondary)] line-clamp-2">{team.description}</p>}

									<div className="flex flex-wrap gap-1.5 text-[11px]">
										<button
											type="button"
											onClick={() => toggleFlag(team, 'verified')}
											className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold cursor-pointer ${
												team.verified
													? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300'
													: 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950/50 dark:border-amber-800 dark:text-amber-300'
											}`}
										>
											<ShieldCheck className="h-3 w-3" /> {team.verified ? 'Verified' : 'Unverified'}
										</button>
										<button
											type="button"
											onClick={() => toggleFlag(team, 'available')}
											className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold cursor-pointer ${
												team.available
													? 'bg-sky-50 border-sky-200 text-sky-700 dark:bg-sky-950/50 dark:border-sky-800 dark:text-sky-300'
													: 'bg-slate-100 border-slate-200 text-slate-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
											}`}
										>
											<CheckCircle2 className="h-3 w-3" /> {team.available ? 'Available' : 'Offline'}
										</button>
									</div>

									<div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border-subtle)] text-center text-xs">
										<div><strong className="block text-[var(--ink-primary)]">{team.stats?.active ?? 0}</strong><span className="text-[10px] text-[var(--ink-muted)]">Active</span></div>
										<div><strong className="block text-emerald-600">{team.stats?.rescued ?? 0}</strong><span className="text-[10px] text-[var(--ink-muted)]">Rescued</span></div>
										<div><strong className="block text-[var(--ink-primary)]">{team.stats?.total ?? 0}</strong><span className="text-[10px] text-[var(--ink-muted)]">Total</span></div>
									</div>
								</div>

								<div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
									<button
										type="button"
										onClick={() => openEdit(team)}
										className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:text-emerald-700 cursor-pointer"
									>
										<Pencil className="h-3.5 w-3.5" /> Edit
									</button>
									<button
										type="button"
										onClick={() => handleDelete(team)}
										className="inline-flex items-center gap-1 rounded-xl bg-rose-50 dark:bg-rose-950/40 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 cursor-pointer"
									>
										<Trash2 className="h-3.5 w-3.5" /> Delete
									</button>
								</div>
							</article>
						))}
					</div>
				)}
			</main>

			<Modal
				isOpen={modalOpen}
				onClose={() => setModalOpen(false)}
				title={editingId ? 'Edit rescue team' : 'Add rescue team'}
				description="Manage rescue team profile details and availability."
			>
				<form onSubmit={handleSave} className="space-y-3.5">
					<div>
						<label className="block text-xs font-bold mb-1">Team name *</label>
						<input required maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
					</div>
					<div className="grid sm:grid-cols-2 gap-3">
						<div>
							<label className="block text-xs font-bold mb-1">Service area *</label>
							<input required maxLength={120} value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
						</div>
						<div>
							<label className="block text-xs font-bold mb-1">City</label>
							<input maxLength={100} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
						</div>
					</div>
					<div className="grid sm:grid-cols-2 gap-3">
						<div>
							<label className="block text-xs font-bold mb-1">Phone</label>
							<input maxLength={40} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
						</div>
						<div>
							<label className="block text-xs font-bold mb-1">Email</label>
							<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
						</div>
					</div>
					<div>
						<label className="block text-xs font-bold mb-1">Specialties (comma-separated)</label>
						<input value={form.specialties} onChange={(e) => setForm({ ...form, specialties: e.target.value })} placeholder="Dog, Cat, Bird" className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
					</div>
					<div>
						<label className="block text-xs font-bold mb-1">Description</label>
						<textarea rows={3} maxLength={1000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
					</div>
					<div className="flex flex-wrap gap-5 pt-1 text-xs font-semibold">
						<label className="flex items-center gap-2 cursor-pointer">
							<input type="checkbox" checked={form.available} onChange={(e) => setForm({ ...form, available: e.target.checked })} className="accent-emerald-600 h-4 w-4" />
							Available for dispatch
						</label>
						<label className="flex items-center gap-2 cursor-pointer">
							<input type="checkbox" checked={form.verified} onChange={(e) => setForm({ ...form, verified: e.target.checked })} className="accent-emerald-600 h-4 w-4" />
							Verified partner
						</label>
					</div>
					<div className="flex justify-end gap-2 pt-3">
						<button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-bold cursor-pointer">
							Cancel
						</button>
						<button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer">
							{saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
							{editingId ? 'Save changes' : 'Create team'}
						</button>
					</div>
				</form>
			</Modal>

			<Footer />
		</div>
	)
}
