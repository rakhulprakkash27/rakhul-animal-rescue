import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
	ArrowLeft,
	ArrowUpRight,
	Eye,
	EyeOff,
	HeartHandshake,
	Loader2,
	Lock,
	Mail,
	MapPin,
	PawPrint,
	Phone,
	User,
} from 'lucide-react'
import { useToast } from '../components/ToastProvider.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { authService } from '../services/authService.js'

function getErrorMessage(error) {
	return error.response?.data?.message || 'We could not create your account. Please try again.'
}

export default function Register() {
	const { signIn } = useAuth()
	const navigate = useNavigate()
	const [searchParams] = useSearchParams()
	const toast = useToast()

	const [accountType, setAccountType] = useState(searchParams.get('type') === 'rescue' ? 'rescue' : 'user')
	const [showPassword, setShowPassword] = useState(false)
	const [isSubmitting, setIsSubmitting] = useState(false)
	const [form, setForm] = useState({
		name: '',
		email: '',
		phone: '',
		password: '',
		teamName: '',
		teamArea: '',
		teamCity: '',
		teamDescription: '',
	})

	function updateField(field, value) {
		setForm((prev) => ({ ...prev, [field]: value }))
	}

	async function handleSubmit(event) {
		event.preventDefault()
		if (isSubmitting) return

		if (form.password.length < 8) {
			toast('Password must be at least 8 characters long.', 'error')
			return
		}

		setIsSubmitting(true)
		try {
			const { data } = await authService.register({
				...form,
				accountType,
			})
			signIn(data)
			toast(
				accountType === 'rescue'
					? 'Rescue team account created! Your profile is live and awaiting admin verification badge.'
					: 'Account created successfully! Welcome to Rescue Connection.',
				'success',
			)
			navigate(data.user.role === 'rescue' ? '/rescue' : '/dashboard', { replace: true })
		} catch (error) {
			toast(getErrorMessage(error), 'error')
		} finally {
			setIsSubmitting(false)
		}
	}

	return (
		<div className="min-h-screen grid lg:grid-cols-12">
			{/* Left visual panel */}
			<div className="hidden lg:flex lg:col-span-5 relative overflow-hidden bg-[#0c271e] text-white p-12 flex-col justify-between">
				<img
					src="https://images.unsplash.com/photo-1518717758536-85ae29035b6d?auto=format&fit=crop&w=1000&q=80"
					alt="Friendly dog ready to be helped"
					className="absolute inset-0 h-full w-full object-cover opacity-35"
				/>
				<div className="absolute inset-0 bg-gradient-to-t from-[#071c15] via-[#071c15]/65 to-[#071c15]/40" />

				<Link to="/" className="relative z-10 inline-flex items-center gap-2.5 w-fit">
					<span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500 text-[#052016]">
						<PawPrint className="h-5 w-5" />
					</span>
					<span className="text-xl font-extrabold tracking-tight">
						Rescue<span className="text-emerald-300">Connection</span>
					</span>
				</Link>

				<div className="relative z-10 space-y-4">
					<h2 className="text-3xl font-extrabold leading-tight">
						Be part of a faster, kinder{' '}
						<span className="font-serif-accent italic font-semibold text-emerald-300">rescue network.</span>
					</h2>
					<ul className="space-y-2.5 text-sm text-emerald-50/85">
						<li className="flex items-center gap-2.5">
							<span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
							Submit injured animal reports with GPS pins
						</li>
						<li className="flex items-center gap-2.5">
							<span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
							Receive instant live status notifications
						</li>
						<li className="flex items-center gap-2.5">
							<span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
							Register your NGO or volunteer squad to respond
						</li>
					</ul>
				</div>
			</div>

			{/* Right form */}
			<main className="lg:col-span-7 flex flex-col justify-center px-5 sm:px-10 py-10">
				<div className="mx-auto w-full max-w-lg">
					<Link
						to="/"
						className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-emerald-600 transition-colors mb-6"
					>
						<ArrowLeft className="h-4 w-4" /> Back home
					</Link>

					<motion.div
						initial={{ opacity: 0, y: 16 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.35 }}
						className="surface-card rounded-3xl p-7 sm:p-9 shadow-xl shadow-emerald-950/5"
					>
						<p className="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-2">
							Join the community
						</p>
						<h1 className="text-3xl font-extrabold tracking-tight text-[var(--ink-primary)]">
							Every helping hand{' '}
							<span className="font-serif-accent italic font-semibold text-emerald-600 dark:text-emerald-400">
								matters.
							</span>
						</h1>

						{/* Account type selector */}
						<div className="mt-6 grid grid-cols-2 gap-2.5 p-1.5 rounded-2xl bg-[var(--bg-soft)] border border-[var(--border-subtle)]">
							<button
								type="button"
								onClick={() => setAccountType('user')}
								className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all cursor-pointer ${
									accountType === 'user'
										? 'bg-[var(--bg-surface)] text-emerald-700 dark:text-emerald-300 shadow-sm'
										: 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
								}`}
							>
								<User className="h-4 w-4" /> Citizen
							</button>
							<button
								type="button"
								onClick={() => setAccountType('rescue')}
								className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all cursor-pointer ${
									accountType === 'rescue'
										? 'bg-[var(--bg-surface)] text-emerald-700 dark:text-emerald-300 shadow-sm'
										: 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
								}`}
							>
								<HeartHandshake className="h-4 w-4" /> Rescue Team
							</button>
						</div>

						<form onSubmit={handleSubmit} className="mt-6 space-y-4">
							<div className="grid sm:grid-cols-2 gap-4">
								<div>
									<label htmlFor="reg-name" className="block text-xs font-bold text-[var(--ink-primary)] mb-1.5">
										Full name *
									</label>
									<div className="relative">
										<User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-muted)]" />
										<input
											id="reg-name"
											required
											maxLength={100}
											value={form.name}
											onChange={(e) => updateField('name', e.target.value)}
											placeholder="Your name"
											autoComplete="name"
											className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] pl-9 pr-3.5 py-2.5 text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none focus:ring-3 focus:ring-emerald-500/15"
										/>
									</div>
								</div>

								<div>
									<label htmlFor="reg-phone" className="block text-xs font-bold text-[var(--ink-primary)] mb-1.5">
										Phone number
									</label>
									<div className="relative">
										<Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-muted)]" />
										<input
											id="reg-phone"
											type="tel"
											maxLength={40}
											value={form.phone}
											onChange={(e) => updateField('phone', e.target.value)}
											placeholder="+91 98765 43210"
											autoComplete="tel"
											className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] pl-9 pr-3.5 py-2.5 text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none focus:ring-3 focus:ring-emerald-500/15"
										/>
									</div>
								</div>
							</div>

							<div>
								<label htmlFor="reg-email" className="block text-xs font-bold text-[var(--ink-primary)] mb-1.5">
									Email address *
								</label>
								<div className="relative">
									<Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-muted)]" />
									<input
										id="reg-email"
										required
										type="email"
										value={form.email}
										onChange={(e) => updateField('email', e.target.value)}
										placeholder="you@example.com"
										autoComplete="email"
										className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] pl-9 pr-3.5 py-2.5 text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none focus:ring-3 focus:ring-emerald-500/15"
									/>
								</div>
							</div>

							<div>
								<label htmlFor="reg-password" className="block text-xs font-bold text-[var(--ink-primary)] mb-1.5">
									Password * <span className="font-normal text-[var(--ink-muted)]">(min 8 characters)</span>
								</label>
								<div className="relative">
									<Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-muted)]" />
									<input
										id="reg-password"
										required
										type={showPassword ? 'text' : 'password'}
										minLength={8}
										maxLength={128}
										value={form.password}
										onChange={(e) => updateField('password', e.target.value)}
										placeholder="Create a strong password"
										autoComplete="new-password"
										className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] pl-9 pr-10 py-2.5 text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none focus:ring-3 focus:ring-emerald-500/15"
									/>
									<button
										type="button"
										onClick={() => setShowPassword((s) => !s)}
										aria-label={showPassword ? 'Hide password' : 'Show password'}
										className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
									>
										{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
									</button>
								</div>
							</div>

							<AnimatePresence initial={false}>
								{accountType === 'rescue' && (
									<motion.div
										initial={{ opacity: 0, height: 0 }}
										animate={{ opacity: 1, height: 'auto' }}
										exit={{ opacity: 0, height: 0 }}
										className="overflow-hidden"
									>
										<div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/30 p-4 space-y-3.5 mt-1">
											<p className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
												<HeartHandshake className="h-4 w-4" /> Rescue team details
											</p>
											<div>
												<label className="block text-[11px] font-bold text-[var(--ink-primary)] mb-1">
													Organization / Team name *
												</label>
												<input
													required={accountType === 'rescue'}
													maxLength={120}
													value={form.teamName}
													onChange={(e) => updateField('teamName', e.target.value)}
													placeholder="e.g., Pawsitive Care Squad"
													className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
												/>
											</div>
											<div className="grid sm:grid-cols-2 gap-3">
												<div>
													<label className="block text-[11px] font-bold text-[var(--ink-primary)] mb-1">
														Service area *
													</label>
													<div className="relative">
														<MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--ink-muted)]" />
														<input
															required={accountType === 'rescue'}
															maxLength={120}
															value={form.teamArea}
															onChange={(e) => updateField('teamArea', e.target.value)}
															placeholder="e.g., Bandra West"
															className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-8 pr-3 py-2 text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
														/>
													</div>
												</div>
												<div>
													<label className="block text-[11px] font-bold text-[var(--ink-primary)] mb-1">
														City
													</label>
													<input
														maxLength={100}
														value={form.teamCity}
														onChange={(e) => updateField('teamCity', e.target.value)}
														placeholder="e.g., Mumbai"
														className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
													/>
												</div>
											</div>
											<div>
												<label className="block text-[11px] font-bold text-[var(--ink-primary)] mb-1">
													Short description
												</label>
												<textarea
													rows={2}
													maxLength={1000}
													value={form.teamDescription}
													onChange={(e) => updateField('teamDescription', e.target.value)}
													placeholder="Describe the animals you rescue and response hours..."
													className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none resize-none"
												/>
											</div>
										</div>
									</motion.div>
								)}
							</AnimatePresence>

							<button
								type="submit"
								disabled={isSubmitting}
								className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 disabled:opacity-65 transition-all cursor-pointer mt-2"
							>
								{isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
								{isSubmitting
									? 'Creating account…'
									: accountType === 'rescue'
										? 'Register rescue team'
										: 'Create account'}
								{!isSubmitting && <ArrowUpRight className="h-4 w-4" />}
							</button>
						</form>

						<p className="mt-6 text-center text-xs text-[var(--ink-muted)]">
							Already have an account?{' '}
							<Link to="/login" className="font-bold text-emerald-700 dark:text-emerald-400 hover:underline">
								Sign in
							</Link>
						</p>
					</motion.div>
				</div>
			</main>
		</div>
	)
}
