import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowUpRight, Eye, EyeOff, Loader2, Lock, Mail, PawPrint, ShieldCheck } from 'lucide-react'
import { useToast } from '../components/ToastProvider.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { authService } from '../services/authService.js'

function getErrorMessage(error) {
	return error.response?.data?.message || 'We could not sign you in. Please check your credentials and try again.'
}

export default function Login() {
	const { signIn } = useAuth()
	const navigate = useNavigate()
	const toast = useToast()
	const [isSubmitting, setIsSubmitting] = useState(false)
	const [showPassword, setShowPassword] = useState(false)
	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')

	async function handleSubmit(event) {
		event.preventDefault()
		if (isSubmitting) return

		setIsSubmitting(true)
		try {
			const { data } = await authService.login({ email: email.trim(), password })
			signIn(data)
			toast(`Welcome back, ${data.user.name}!`, 'success')

			if (data.user.role === 'admin') {
				navigate('/admin', { replace: true })
			} else if (data.user.role === 'rescue') {
				navigate('/rescue', { replace: true })
			} else {
				navigate('/dashboard', { replace: true })
			}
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
					src="https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=1000&q=80"
					alt="Two happy rescued dogs"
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
					<p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-semibold text-emerald-200">
						<ShieldCheck className="h-3.5 w-3.5" /> Secure JWT-protected access
					</p>
					<h2 className="text-3xl font-extrabold leading-tight">
						Every report helps bring an animal closer to{' '}
						<span className="font-serif-accent italic font-semibold text-emerald-300">safety.</span>
					</h2>
					<p className="text-sm text-emerald-50/80 leading-relaxed max-w-sm">
						Sign in to track your submitted rescues, coordinate team dispatches, or manage community reports.
					</p>
				</div>
			</div>

			{/* Right form panel */}
			<main className="lg:col-span-7 flex flex-col justify-center px-5 sm:px-10 py-10">
				<div className="mx-auto w-full max-w-md">
					<Link
						to="/"
						className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-emerald-600 transition-colors mb-8"
					>
						<ArrowLeft className="h-4 w-4" /> Back home
					</Link>

					<motion.div
						initial={{ opacity: 0, y: 16 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.35 }}
						className="surface-card rounded-3xl p-7 sm:p-9 shadow-xl shadow-emerald-950/5"
					>
						<div className="lg:hidden flex items-center gap-2 mb-6">
							<span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-600 text-white">
								<PawPrint className="h-4 w-4" />
							</span>
							<span className="font-extrabold text-base">
								Rescue<span className="text-emerald-600">Connection</span>
							</span>
						</div>

						<p className="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-2">
							Welcome back
						</p>
						<h1 className="text-3xl font-extrabold tracking-tight text-[var(--ink-primary)]">
							Good to see you{' '}
							<span className="font-serif-accent italic font-semibold text-emerald-600 dark:text-emerald-400">
								again.
							</span>
						</h1>
						<p className="mt-2 text-xs text-[var(--ink-muted)] leading-relaxed">
							Sign in to follow your rescue reports or access your team dashboard.
						</p>

						<form onSubmit={handleSubmit} className="mt-7 space-y-4">
							<div>
								<label htmlFor="login-email" className="block text-xs font-bold text-[var(--ink-primary)] mb-1.5">
									Email address
								</label>
								<div className="relative">
									<Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-muted)]" />
									<input
										id="login-email"
										required
										type="email"
										value={email}
										onChange={(e) => setEmail(e.target.value)}
										placeholder="you@example.com"
										autoComplete="email"
										className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] pl-10 pr-4 py-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-emerald-500 focus:outline-none focus:ring-3 focus:ring-emerald-500/15"
									/>
								</div>
							</div>

							<div>
								<label htmlFor="login-password" className="block text-xs font-bold text-[var(--ink-primary)] mb-1.5">
									Password
								</label>
								<div className="relative">
									<Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-muted)]" />
									<input
										id="login-password"
										required
										type={showPassword ? 'text' : 'password'}
										value={password}
										onChange={(e) => setPassword(e.target.value)}
										placeholder="Enter your password"
										autoComplete="current-password"
										className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] pl-10 pr-11 py-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-emerald-500 focus:outline-none focus:ring-3 focus:ring-emerald-500/15"
									/>
									<button
										type="button"
										onClick={() => setShowPassword((s) => !s)}
										aria-label={showPassword ? 'Hide password' : 'Show password'}
										className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
									>
										{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
									</button>
								</div>
							</div>

							<button
								type="submit"
								disabled={isSubmitting}
								className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 disabled:opacity-65 transition-all cursor-pointer mt-2"
							>
								{isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
								{isSubmitting ? 'Signing in…' : 'Sign in'}
								{!isSubmitting && <ArrowUpRight className="h-4 w-4" />}
							</button>
						</form>

						<p className="mt-6 text-center text-xs text-[var(--ink-muted)]">
							New to Rescue Connection?{' '}
							<Link to="/register" className="font-bold text-emerald-700 dark:text-emerald-400 hover:underline">
								Create an account
							</Link>
						</p>
					</motion.div>
				</div>
			</main>
		</div>
	)
}
