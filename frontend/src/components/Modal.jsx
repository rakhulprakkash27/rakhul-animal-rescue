import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

export default function Modal({ isOpen, onClose, title, description, children, maxWidth = 'max-w-lg' }) {
	return (
		<AnimatePresence>
			{isOpen && (
				<div className="fixed inset-0 z-[1100] flex items-center justify-center p-4">
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className="fixed inset-0 bg-[#081c14]/55 backdrop-blur-xs"
						onClick={onClose}
					/>
					<motion.div
						initial={{ opacity: 0, scale: 0.96, y: 12 }}
						animate={{ opacity: 1, scale: 1, y: 0 }}
						exit={{ opacity: 0, scale: 0.96, y: 10 }}
						transition={{ duration: 0.2, ease: 'easeOut' }}
						role="dialog"
						aria-modal="true"
						className={`relative z-10 w-full ${maxWidth} rounded-3xl surface-card shadow-2xl shadow-emerald-950/25 overflow-hidden`}
					>
						<div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-6 py-5">
							<div>
								<h2 className="text-lg font-bold text-[var(--ink-primary)]">{title}</h2>
								{description && <p className="mt-1 text-sm text-[var(--ink-muted)]">{description}</p>}
							</div>
							<button
								type="button"
								onClick={onClose}
								aria-label="Close modal"
								className="rounded-xl p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-soft)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
							>
								<X className="h-5 w-5" />
							</button>
						</div>
						<div className="p-6 max-h-[80vh] overflow-y-auto">{children}</div>
					</motion.div>
				</div>
			)}
		</AnimatePresence>
	)
}
