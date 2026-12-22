import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { PawPrint } from 'lucide-react'

const SPLASH_KEY = 'animal-rescue-splash-shown'

export default function SplashScreen() {
	const [visible, setVisible] = useState(() => {
		if (typeof window === 'undefined') return false
		// Show splash on standalone PWA launches or first load in session
		const isStandalone =
			window.matchMedia?.('(display-mode: standalone)').matches ||
			window.navigator.standalone === true
		if (isStandalone) return true
		return !window.sessionStorage.getItem(SPLASH_KEY)
	})

	useEffect(() => {
		if (!visible) return undefined
		window.sessionStorage.setItem(SPLASH_KEY, '1')
		const timer = setTimeout(() => setVisible(false), 750)
		return () => clearTimeout(timer)
	}, [visible])

	return (
		<AnimatePresence>
			{visible && (
				<motion.div
					initial={{ opacity: 1 }}
					exit={{ opacity: 0 }}
					transition={{ duration: 0.35, ease: 'easeOut' }}
					aria-hidden="true"
					className="fixed inset-0 z-[2000] flex flex-col items-center justify-center bg-gradient-to-br from-[#064e3b] via-[#059669] to-[#047857] text-white"
				>
					<motion.div
						initial={{ scale: 0.85, opacity: 0 }}
						animate={{ scale: 1, opacity: 1 }}
						transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
						className="flex flex-col items-center gap-4"
					>
						<div className="grid h-20 w-20 place-items-center rounded-[1.75rem] bg-white text-emerald-600 shadow-2xl shadow-emerald-950/35">
							<PawPrint className="h-10 w-10" />
						</div>
						<div className="text-center">
							<h1 className="text-2xl font-extrabold tracking-tight">Animal Rescue</h1>
							<p className="mt-1 text-xs font-medium text-emerald-100/90 tracking-wide">
								Every life deserves a second chance
							</p>
						</div>
						<div className="mt-3 h-1 w-28 overflow-hidden rounded-full bg-white/25">
							<motion.div
								initial={{ x: '-100%' }}
								animate={{ x: '100%' }}
								transition={{ duration: 0.85, ease: 'easeInOut', repeat: Infinity }}
								className="h-full w-1/2 rounded-full bg-white"
							/>
						</div>
					</motion.div>
				</motion.div>
			)}
		</AnimatePresence>
	)
}
