import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { MessageCircleQuestion, Send, Sparkles, X } from 'lucide-react'
import { api } from '../services/api.js'

const welcomeMessage = {
	role: 'assistant',
	content: 'Hi! I am your Rescue Connection guide. Ask me about reporting an injured animal, using GPS location, joining as a rescue team, or tracking a request.',
}

export default function AssistantWidget() {
	const [isOpen, setIsOpen] = useState(false)
	const [messages, setMessages] = useState([welcomeMessage])
	const [draft, setDraft] = useState('')
	const [isSending, setIsSending] = useState(false)
	const inputRef = useRef(null)
	const endRef = useRef(null)

	useEffect(() => {
		const openAssistant = () => setIsOpen(true)
		window.addEventListener('open-rescue-assistant', openAssistant)
		return () => window.removeEventListener('open-rescue-assistant', openAssistant)
	}, [])

	useEffect(() => {
		if (isOpen) {
			inputRef.current?.focus()
			endRef.current?.scrollIntoView({ behavior: 'smooth' })
		}
	}, [isOpen, messages.length])

	async function sendMessage(event) {
		event.preventDefault()
		const message = draft.trim()
		if (!message || isSending) return
		const nextMessages = [...messages, { role: 'user', content: message }]
		setMessages(nextMessages)
		setDraft('')
		setIsSending(true)
		try {
			const { data } = await api.post('/assistant/chat', { message, history: messages.slice(-8) })
			setMessages([...nextMessages, { role: 'assistant', content: data.answer }])
		} catch {
			setMessages([
				...nextMessages,
				{
					role: 'assistant',
					content: 'I cannot reach the assistant right now. You can still submit a rescue report from the Report an animal page.',
				},
			])
		} finally {
			setIsSending(false)
		}
	}

	return (
		<div className="fixed bottom-5 right-5 z-40">
			<AnimatePresence mode="wait">
				{isOpen ? (
					<motion.section
						key="panel"
						initial={{ opacity: 0, y: 18, scale: 0.95 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: 14, scale: 0.96 }}
						transition={{ duration: 0.2, ease: 'easeOut' }}
						aria-label="Rescue Connection assistant"
						className="flex w-[min(370px,calc(100vw-2.5rem))] h-[min(520px,calc(100vh-5rem))] flex-col overflow-hidden rounded-3xl surface-card shadow-2xl shadow-emerald-950/25"
					>
						<div className="flex items-center justify-between bg-gradient-to-r from-emerald-700 to-emerald-600 px-5 py-4 text-white">
							<div className="flex items-center gap-2.5">
								<span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15">
									<Sparkles className="h-4 w-4" />
								</span>
								<div>
									<p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-100">Rescue Guide</p>
									<h2 className="text-sm font-bold leading-tight">Ask for help</h2>
								</div>
							</div>
							<button
								type="button"
								onClick={() => setIsOpen(false)}
								aria-label="Close assistant"
								className="rounded-lg p-1.5 hover:bg-white/15 transition-colors cursor-pointer"
							>
								<X className="h-5 w-5" />
							</button>
						</div>

						<div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[var(--bg-page)]" aria-live="polite">
							{messages.map((item, index) => (
								<div
									key={`${item.role}-${index}`}
									className={`flex ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}
								>
									<div
										className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
											item.role === 'user'
												? 'bg-emerald-600 text-white rounded-br-sm'
												: 'surface-card text-[var(--ink-primary)] rounded-bl-sm'
										}`}
									>
										{item.content}
									</div>
								</div>
							))}
							{isSending && (
								<div className="flex justify-start">
									<div className="surface-card rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs text-[var(--ink-muted)] italic">
										Thinking…
									</div>
								</div>
							)}
							<div ref={endRef} />
						</div>

						<form onSubmit={sendMessage} className="flex items-center gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
							<input
								ref={inputRef}
								value={draft}
								onChange={(e) => setDraft(e.target.value)}
								placeholder="Ask a question..."
								maxLength={1200}
								className="flex-1 min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-emerald-500 focus:outline-none"
							/>
							<button
								type="submit"
								aria-label="Send question"
								disabled={isSending || !draft.trim()}
								className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40 transition-colors cursor-pointer"
							>
								<Send className="h-4 w-4" />
							</button>
						</form>
					</motion.section>
				) : (
					<motion.button
						key="launcher"
						initial={{ scale: 0.9, opacity: 0 }}
						animate={{ scale: 1, opacity: 1 }}
						exit={{ scale: 0.9, opacity: 0 }}
						whileHover={{ y: -2 }}
						whileTap={{ scale: 0.97 }}
						type="button"
						onClick={() => setIsOpen(true)}
						aria-label="Open rescue assistant"
						className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-xs font-bold text-white shadow-xl shadow-emerald-900/25 hover:bg-emerald-700 transition-colors cursor-pointer"
					>
						<MessageCircleQuestion className="h-4 w-4" />
						<span>Ask for help</span>
					</motion.button>
				)}
			</AnimatePresence>
		</div>
	)
}
