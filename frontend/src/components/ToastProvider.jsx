import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'

const ToastContext = createContext(null)

const VARIANTS = {
	success: {
		icon: CheckCircle2,
		className: 'border-emerald-200 dark:border-emerald-800/70 bg-white dark:bg-[#13221c] text-[#0f2920] dark:text-[#edf7f1]',
		iconClass: 'text-emerald-600 dark:text-emerald-400',
	},
	error: {
		icon: XCircle,
		className: 'border-rose-200 dark:border-rose-900/70 bg-white dark:bg-[#1e1517] text-rose-900 dark:text-rose-100',
		iconClass: 'text-rose-600 dark:text-rose-400',
	},
	warning: {
		icon: AlertTriangle,
		className: 'border-amber-200 dark:border-amber-800/70 bg-white dark:bg-[#1f1c13] text-amber-900 dark:text-amber-100',
		iconClass: 'text-amber-600 dark:text-amber-400',
	},
	info: {
		icon: Info,
		className: 'border-sky-200 dark:border-sky-800/70 bg-white dark:bg-[#131d24] text-sky-900 dark:text-sky-100',
		iconClass: 'text-sky-600 dark:text-sky-400',
	},
}

export function ToastProvider({ children }) {
	const [toasts, setToasts] = useState([])
	const timers = useRef(new Map())
	const nextId = useRef(0)

	const dismissToast = useCallback((id) => {
		setToasts((current) => current.filter((toast) => toast.id !== id))
		const timer = timers.current.get(id)
		if (timer) clearTimeout(timer)
		timers.current.delete(id)
	}, [])

	const showToast = useCallback((message, variant = 'success') => {
		const id = ++nextId.current
		setToasts((current) => [...current.slice(-3), { id, message, variant }])
		timers.current.set(id, setTimeout(() => dismissToast(id), 5500))
	}, [dismissToast])

	useEffect(() => () => {
		for (const timer of timers.current.values()) clearTimeout(timer)
		timers.current.clear()
	}, [])

	return (
		<ToastContext.Provider value={showToast}>
			{children}
			<div
				className="fixed top-4 right-4 z-[1200] flex flex-col gap-2.5 w-[min(390px,calc(100vw-2rem))] pointer-events-none"
				aria-live="polite"
				aria-relevant="additions"
			>
				<AnimatePresence initial={false}>
					{toasts.map((toast) => {
						const config = VARIANTS[toast.variant] || VARIANTS.success
						const Icon = config.icon
						return (
							<motion.div
								key={toast.id}
								initial={{ opacity: 0, y: -16, scale: 0.96 }}
								animate={{ opacity: 1, y: 0, scale: 1 }}
								exit={{ opacity: 0, x: 30, scale: 0.95 }}
								transition={{ duration: 0.22, ease: 'easeOut' }}
								role={toast.variant === 'error' ? 'alert' : 'status'}
								className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-lg shadow-emerald-950/10 ${config.className}`}
							>
								<Icon className={`h-5 w-5 shrink-0 mt-0.5 ${config.iconClass}`} />
								<p className="flex-1 text-sm font-medium leading-snug">{toast.message}</p>
								<button
									type="button"
									aria-label="Dismiss notification"
									onClick={() => dismissToast(toast.id)}
									className="shrink-0 rounded-lg p-0.5 opacity-60 hover:opacity-100 transition-opacity cursor-pointer"
								>
									<X className="h-4 w-4" />
								</button>
							</motion.div>
						)
					})}
				</AnimatePresence>
			</div>
		</ToastContext.Provider>
	)
}

export function useToast() {
	const context = useContext(ToastContext)
	if (!context) throw new Error('useToast must be used within ToastProvider.')
	return context
}
