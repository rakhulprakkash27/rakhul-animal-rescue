import { useEffect, useState } from 'react'
import { CheckCircle2, Download, PlusSquare, Share, Smartphone } from 'lucide-react'
import Modal from './Modal.jsx'
import { useToast } from './ToastProvider.jsx'

function detectStandalone() {
	if (typeof window === 'undefined') return false
	return (
		window.matchMedia?.('(display-mode: standalone)').matches ||
		window.navigator.standalone === true
	)
}

function detectIOS() {
	if (typeof window === 'undefined') return false
	const ua = window.navigator.userAgent || ''
	return /iPad|iPhone|iPod/.test(ua) && !window.MSStream
}

export default function InstallAppButton({ variant = 'navbar', className = '' }) {
	const toast = useToast()
	const [deferredPrompt, setDeferredPrompt] = useState(null)
	const [isInstalled, setIsInstalled] = useState(detectStandalone)
	const [iosOpen, setIosOpen] = useState(false)
	const [guideOpen, setGuideOpen] = useState(false)
	const isIOS = detectIOS()

	useEffect(() => {
		const handleBeforeInstall = (event) => {
			event.preventDefault()
			setDeferredPrompt(event)
		}
		const handleInstalled = () => {
			setIsInstalled(true)
			setDeferredPrompt(null)
			toast('Animal Rescue app installed successfully!', 'success')
		}

		window.addEventListener('beforeinstallprompt', handleBeforeInstall)
		window.addEventListener('appinstalled', handleInstalled)
		return () => {
			window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
			window.removeEventListener('appinstalled', handleInstalled)
		}
	}, [toast])

	if (isInstalled) return null

	async function handleInstallClick() {
		if (deferredPrompt) {
			deferredPrompt.prompt()
			const { outcome } = await deferredPrompt.userChoice
			if (outcome === 'accepted') {
				setDeferredPrompt(null)
			}
			return
		}
		if (isIOS) {
			setIosOpen(true)
			return
		}
		setGuideOpen(true)
	}

	const label = 'Install App'

	return (
		<>
			{variant === 'navbar' ? (
				<button
					type="button"
					onClick={handleInstallClick}
					className={`inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors cursor-pointer whitespace-nowrap ${className}`}
				>
					<Download className="h-3.5 w-3.5" />
					<span className="hidden lg:inline">{label}</span>
					<span className="lg:hidden">App</span>
				</button>
			) : (
				<button
					type="button"
					onClick={handleInstallClick}
					className={`inline-flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3 text-xs sm:text-sm font-bold text-[var(--ink-primary)] hover:border-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer ${className}`}
				>
					<Smartphone className="h-4 w-4 text-emerald-600" />
					{label}
				</button>
			)}

			{/* iOS Safari Installation Modal */}
			<Modal
				isOpen={iosOpen}
				onClose={() => setIosOpen(false)}
				title="Install Animal Rescue on iPhone / iPad"
				description="Add Animal Rescue to your home screen for one-tap emergency reporting and full-screen access."
			>
				<ol className="space-y-4 text-sm text-[var(--ink-secondary)]">
					<li className="flex items-start gap-3">
						<span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
							1
						</span>
						<div>
							<p className="font-bold text-[var(--ink-primary)] flex items-center gap-1.5">
								Tap the Share button <Share className="h-4 w-4 text-emerald-600" />
							</p>
							<p className="text-xs text-[var(--ink-muted)] mt-0.5">
								Look at the bottom navigation bar in Safari (or top bar on iPad).
							</p>
						</div>
					</li>
					<li className="flex items-start gap-3">
						<span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
							2
						</span>
						<div>
							<p className="font-bold text-[var(--ink-primary)] flex items-center gap-1.5">
								Select &ldquo;Add to Home Screen&rdquo; <PlusSquare className="h-4 w-4 text-emerald-600" />
							</p>
							<p className="text-xs text-[var(--ink-muted)] mt-0.5">
								Scroll down in the share sheet menu until you see this option.
							</p>
						</div>
					</li>
					<li className="flex items-start gap-3">
						<span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
							3
						</span>
						<div>
							<p className="font-bold text-[var(--ink-primary)] flex items-center gap-1.5">
								Tap &ldquo;Add&rdquo; <CheckCircle2 className="h-4 w-4 text-emerald-600" />
							</p>
							<p className="text-xs text-[var(--ink-muted)] mt-0.5">
								The Animal Rescue icon will appear on your home screen and open in standalone app mode.
							</p>
						</div>
					</li>
				</ol>
				<button
					type="button"
					onClick={() => setIosOpen(false)}
					className="mt-6 w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 cursor-pointer"
				>
					Got it
				</button>
			</Modal>

			{/* Generic desktop / browser install instructions */}
			<Modal
				isOpen={guideOpen}
				onClose={() => setGuideOpen(false)}
				title="Install Animal Rescue App"
				description="Run Animal Rescue like a native app on Android, iPhone, Windows, or macOS."
			>
				<div className="space-y-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
					<div className="rounded-2xl bg-[var(--bg-soft)] p-3.5 space-y-1">
						<p className="font-bold text-[var(--ink-primary)]">Android (Chrome / Edge)</p>
						<p>Open the browser menu (⋮) and tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
					</div>
					<div className="rounded-2xl bg-[var(--bg-soft)] p-3.5 space-y-1">
						<p className="font-bold text-[var(--ink-primary)]">iPhone / iPad (Safari)</p>
						<p>Tap <strong>Share</strong> → <strong>Add to Home Screen</strong> → <strong>Add</strong>.</p>
					</div>
					<div className="rounded-2xl bg-[var(--bg-soft)] p-3.5 space-y-1">
						<p className="font-bold text-[var(--ink-primary)]">Windows / macOS (Chrome / Edge)</p>
						<p>Click the <strong>Install icon</strong> on the right side of the browser address bar to install the standalone desktop app.</p>
					</div>
				</div>
				<button
					type="button"
					onClick={() => setGuideOpen(false)}
					className="mt-5 w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 cursor-pointer"
				>
					Close
				</button>
			</Modal>
		</>
	)
}
