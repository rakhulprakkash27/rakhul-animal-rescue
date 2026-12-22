import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { WifiOff } from 'lucide-react'
import { useOnlineStatus } from '../hooks/useOnlineStatus.js'
import { useToast } from './ToastProvider.jsx'

export default function OfflineBanner() {
	const isOnline = useOnlineStatus()
	const toast = useToast()
	const wasOfflineRef = useRef(false)

	useEffect(() => {
		if (!isOnline) {
			wasOfflineRef.current = true
		} else if (wasOfflineRef.current) {
			wasOfflineRef.current = false
			toast('You are back online! Live rescue tracking is restored.', 'success')
		}
	}, [isOnline, toast])

	return (
		<AnimatePresence>
			{!isOnline && (
				<motion.div
					initial={{ height: 0, opacity: 0 }}
					animate={{ height: 'auto', opacity: 1 }}
					exit={{ height: 0, opacity: 0 }}
					transition={{ duration: 0.2 }}
					role="alert"
					aria-live="assertive"
					className="sticky top-0 z-[1050] bg-amber-600 text-white shadow-md overflow-hidden"
				>
					<div className="mx-auto max-w-7xl px-4 py-2.5 flex items-center justify-center gap-2.5 text-xs sm:text-sm font-semibold text-center">
						<WifiOff className="h-4 w-4 shrink-0" />
						<span>
							You&apos;re offline. You can view cached pages, but new rescue reports cannot be submitted until you reconnect.
						</span>
					</div>
				</motion.div>
			)}
		</AnimatePresence>
	)
}
