import { useCallback, useEffect, useState } from 'react'
import { Loader2, Search, Shield, Trash2 } from 'lucide-react'
import AdminNav from '../../components/AdminNav.jsx'
import Navbar from '../../components/Navbar.jsx'
import Footer from '../../components/Footer.jsx'
import { ReportListSkeleton } from '../../components/Skeletons.jsx'
import { useToast } from '../../components/ToastProvider.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { rescueService } from '../../services/rescueService.js'

export default function Users() {
	const { user: currentUser } = useAuth()
	const toast = useToast()
	const [users, setUsers] = useState([])
	const [teams, setTeams] = useState([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState('')
	const [search, setSearch] = useState('')
	const [roleFilter, setRoleFilter] = useState('')
	const [busyId, setBusyId] = useState('')

	const loadUsers = useCallback(async () => {
		try {
			const { data } = await rescueService.listUsers({
				search: search.trim() || undefined,
				role: roleFilter || undefined,
			})
			setUsers(Array.isArray(data) ? data : [])
			setError('')
		} catch (err) {
			setError(err.response?.data?.message || 'Could not load users.')
		} finally {
			setLoading(false)
		}
	}, [search, roleFilter])

	useEffect(() => {
		const timer = setTimeout(() => loadUsers(), search ? 250 : 0)
		return () => clearTimeout(timer)
	}, [loadUsers, search])

	useEffect(() => {
		rescueService
			.listTeams()
			.then(({ data }) => setTeams(Array.isArray(data) ? data : []))
			.catch(() => setTeams([]))
	}, [])

	async function handleRoleChange(targetUser, role) {
		setBusyId(targetUser.id)
		try {
			await rescueService.updateUserRole(targetUser.id, { role })
			toast(`Updated ${targetUser.name}'s role to ${role}.`, 'success')
			await loadUsers()
		} catch (err) {
			toast(err.response?.data?.message || 'Role update failed.', 'error')
		} finally {
			setBusyId('')
		}
	}

	async function handleTeamAssign(targetUser, teamId) {
		setBusyId(targetUser.id)
		try {
			await rescueService.updateUserRole(targetUser.id, { role: targetUser.role, teamId: teamId || null })
			toast(`Updated team link for ${targetUser.name}.`, 'success')
			await loadUsers()
		} catch (err) {
			toast(err.response?.data?.message || 'Team update failed.', 'error')
		} finally {
			setBusyId('')
		}
	}

	async function handleDelete(targetUser) {
		setBusyId(targetUser.id)
		try {
			await rescueService.deleteUser(targetUser.id)
			toast(`Removed ${targetUser.name}.`, 'success')
			await loadUsers()
		} catch (err) {
			toast(err.response?.data?.message || 'Could not delete user.', 'error')
		} finally {
			setBusyId('')
		}
	}

	return (
		<div className="min-h-screen flex flex-col">
			<Navbar />

			<main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
				<div>
					<p className="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-1.5">
						Admin management
					</p>
					<h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink-primary)]">
						Users &amp; Roles
					</h1>
					<p className="mt-1.5 text-sm text-[var(--ink-muted)]">
						Assign roles for citizens, rescue team members, and administrators.
					</p>
				</div>

				<AdminNav />

				<div className="surface-card rounded-2xl p-4 grid gap-3 sm:grid-cols-3">
					<div className="relative sm:col-span-2">
						<Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-muted)]" />
						<input
							value={search}
							onChange={(e) => setSearch(e.target.value)}
							placeholder="Search by name, email, or phone..."
							className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] pl-10 pr-3.5 py-2.5 text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
						/>
					</div>
					<select
						value={roleFilter}
						onChange={(e) => setRoleFilter(e.target.value)}
						className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2.5 text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
					>
						<option value="">All roles</option>
						<option value="user">Citizens (user)</option>
						<option value="rescue">Rescue teams</option>
						<option value="admin">Administrators</option>
					</select>
				</div>

				{loading ? (
					<ReportListSkeleton count={5} />
				) : error ? (
					<div role="alert" className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-5 text-sm text-rose-800 dark:text-rose-200">
						{error}
					</div>
				) : (
					<div className="surface-card rounded-3xl overflow-hidden">
						<div className="overflow-x-auto">
							<table className="w-full text-left text-xs">
								<thead className="bg-[var(--bg-soft)] border-b border-[var(--border-subtle)] text-[var(--ink-secondary)] uppercase tracking-wider text-[11px]">
									<tr>
										<th className="px-5 py-3.5 font-bold">User</th>
										<th className="px-5 py-3.5 font-bold">Role</th>
										<th className="px-5 py-3.5 font-bold">Linked Team</th>
										<th className="px-5 py-3.5 font-bold text-center">Reports</th>
										<th className="px-5 py-3.5 font-bold text-right">Actions</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-[var(--border-subtle)]">
									{users.map((entry) => {
										const isSelf = entry.id === currentUser?.id
										return (
											<tr key={entry.id} className="hover:bg-[var(--bg-soft)]/40">
												<td className="px-5 py-4">
													<p className="font-bold text-[var(--ink-primary)] flex items-center gap-1.5">
														{entry.name}
														{isSelf && (
															<span className="rounded-full bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
																You
															</span>
														)}
													</p>
													<p className="text-[var(--ink-muted)] mt-0.5">{entry.email}</p>
												</td>
												<td className="px-5 py-4">
													<select
														disabled={busyId === entry.id || isSelf}
														value={entry.role}
														onChange={(e) => handleRoleChange(entry, e.target.value)}
														className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)] disabled:opacity-60"
													>
														<option value="user">user</option>
														<option value="rescue">rescue</option>
														<option value="admin">admin</option>
													</select>
												</td>
												<td className="px-5 py-4">
													{entry.role === 'rescue' ? (
														<select
															disabled={busyId === entry.id}
															value={entry.team?.id || entry.team?._id || ''}
															onChange={(e) => handleTeamAssign(entry, e.target.value)}
															className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2.5 py-1.5 text-xs text-[var(--ink-primary)] max-w-[180px]"
														>
															<option value="">No team linked</option>
															{teams.map((t) => (
																<option key={t.id} value={t.id}>{t.name}</option>
															))}
														</select>
													) : (
														<span className="text-[var(--ink-muted)]">—</span>
													)}
												</td>
												<td className="px-5 py-4 text-center font-bold text-[var(--ink-primary)]">
													{entry.reportsCount ?? 0}
												</td>
												<td className="px-5 py-4 text-right">
													{busyId === entry.id ? (
														<Loader2 className="h-4 w-4 animate-spin inline text-emerald-600" />
													) : isSelf ? (
														<span className="inline-flex items-center gap-1 text-[var(--ink-muted)]">
															<Shield className="h-3.5 w-3.5" /> Protected
														</span>
													) : (
														<button
															type="button"
															onClick={() => handleDelete(entry)}
															className="inline-flex items-center gap-1 rounded-xl bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 cursor-pointer"
														>
															<Trash2 className="h-3.5 w-3.5" /> Remove
														</button>
													)}
												</td>
											</tr>
										)
									})}
								</tbody>
							</table>
						</div>
					</div>
				)}
			</main>

			<Footer />
		</div>
	)
}
