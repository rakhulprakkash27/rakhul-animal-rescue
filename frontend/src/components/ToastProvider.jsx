import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

const ToastContext = createContext(null)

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
		setToasts((current) => [...current.slice(-2), { id, message, variant }])
		timers.current.set(id, setTimeout(() => dismissToast(id), 6000))
	}, [dismissToast])

	useEffect(() => () => {
		for (const timer of timers.current.values()) clearTimeout(timer)
		timers.current.clear()
	}, [])

	return (
		<ToastContext.Provider value={showToast}>
			{children}
			<div className="toast-stack" aria-live="polite" aria-relevant="additions">
				{toasts.map((toast) => (
					<div key={toast.id} className={`toast toast-${toast.variant}`} role={toast.variant === 'error' ? 'alert' : 'status'}>
						<span>{toast.message}</span>
						<button type="button" aria-label="Dismiss notification" onClick={() => dismissToast(toast.id)}>×</button>
					</div>
				))}
			</div>
		</ToastContext.Provider>
	)
}

export function useToast() {
	const context = useContext(ToastContext)
	if (!context) throw new Error('useToast must be used within ToastProvider.')
	return context
}
