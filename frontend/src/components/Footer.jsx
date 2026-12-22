import { Link } from 'react-router-dom'
import { ArrowUp, Heart, PawPrint, PhoneCall } from 'lucide-react'
import InstallAppButton from './InstallAppButton.jsx'
import QrCodeButton from './QrCodeModal.jsx'

export default function Footer() {
	return (
		<footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] mt-16">
			<div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
				<div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
					<div className="space-y-3 sm:col-span-2 lg:col-span-1">
						<Link to="/" className="inline-flex items-center gap-2.5">
							<span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-600 text-white">
								<PawPrint className="h-5 w-5" />
							</span>
							<span className="text-base font-extrabold tracking-tight text-[var(--ink-primary)]">
								Rescue<span className="text-emerald-600 dark:text-emerald-400">Connection</span>
							</span>
						</Link>
						<p className="text-xs leading-relaxed text-[var(--ink-muted)] max-w-xs">
							Connecting compassionate citizens with dedicated animal rescue teams through real-time GPS reporting and coordinated care.
						</p>
						<div className="flex flex-wrap items-center gap-2 pt-1">
							<InstallAppButton variant="navbar" />
							<QrCodeButton />
						</div>
					</div>

					<div>
						<h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] mb-3">Platform</h3>
						<ul className="space-y-2 text-xs text-[var(--ink-muted)]">
							<li><Link to="/report" className="hover:text-emerald-600 transition-colors">Report an animal</Link></li>
							<li><Link to="/#how-it-works" className="hover:text-emerald-600 transition-colors">How it works</Link></li>
							<li><Link to="/#teams" className="hover:text-emerald-600 transition-colors">Rescue teams</Link></li>
						</ul>
					</div>

					<div>
						<h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] mb-3">Community</h3>
						<ul className="space-y-2 text-xs text-[var(--ink-muted)]">
							<li><Link to="/register" className="hover:text-emerald-600 transition-colors">Create account</Link></li>
							<li><Link to="/register?type=rescue" className="hover:text-emerald-600 transition-colors">Join as a rescue team</Link></li>
							<li><Link to="/login" className="hover:text-emerald-600 transition-colors">Sign in</Link></li>
						</ul>
					</div>

					<div className="rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-900/60 p-4 space-y-2">
						<div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-xs">
							<PhoneCall className="h-4 w-4" /> Immediate danger?
						</div>
						<p className="text-[11px] leading-relaxed text-emerald-900/80 dark:text-emerald-200/80">
							Contact your local emergency or municipal animal control helpline right away while submitting your report here.
						</p>
					</div>
				</div>

				<div className="mt-10 pt-6 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--ink-muted)]">
					<span>© {new Date().getFullYear()} Rescue Connection. All rights reserved.</span>
					<span className="inline-flex items-center gap-1">
						Built with <Heart className="h-3.5 w-3.5 text-emerald-600 fill-emerald-600" /> for the ones without a voice.
					</span>
					<button
						type="button"
						onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
						className="inline-flex items-center gap-1 font-semibold text-[var(--ink-primary)] hover:text-emerald-600 transition-colors cursor-pointer"
					>
						Back to top <ArrowUp className="h-3.5 w-3.5" />
					</button>
				</div>
			</div>
		</footer>
	)
}
