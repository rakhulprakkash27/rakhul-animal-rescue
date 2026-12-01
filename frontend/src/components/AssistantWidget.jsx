import { useEffect, useRef, useState } from 'react'
import { api } from '../services/api.js'

const welcomeMessage = { role: 'assistant', content: 'Hi, I am here to help you use Rescue Connection. Ask me about reporting an animal, volunteering, or following a rescue request.' }

export default function AssistantWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([welcomeMessage])
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const inputRef = useRef(null)

  useEffect(() => {
    const openAssistant = () => setIsOpen(true)
    window.addEventListener('open-rescue-assistant', openAssistant)
    return () => window.removeEventListener('open-rescue-assistant', openAssistant)
  }, [])

  useEffect(() => {
    if (isOpen) inputRef.current?.focus()
  }, [isOpen])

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
      setMessages([...nextMessages, { role: 'assistant', content: 'I cannot reach the assistant right now. You can still report an animal from the Report an animal page.' }])
    } finally {
      setIsSending(false)
    }
  }

  return <div className="assistant-widget">
    {isOpen && <section className="assistant-panel" aria-label="Rescue Connection assistant">
      <div className="assistant-header"><div><span className="assistant-kicker">Rescue Connection</span><h2>Ask for help</h2></div><button className="assistant-close" type="button" onClick={() => setIsOpen(false)} aria-label="Close assistant">×</button></div>
      <div className="assistant-messages" aria-live="polite">{messages.map((item, index) => <div className={`assistant-message ${item.role}`} key={`${item.role}-${index}`}><span>{item.content}</span></div>)}{isSending && <div className="assistant-message assistant"><span className="assistant-typing">Thinking...</span></div>}</div>
      <form className="assistant-form" onSubmit={sendMessage}><input ref={inputRef} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask a question..." aria-label="Ask the assistant" maxLength="1200" /><button type="submit" aria-label="Send question" disabled={isSending || !draft.trim()}>↑</button></form>
    </section>}
    {!isOpen && <button className="assistant-launcher" type="button" onClick={() => setIsOpen(true)} aria-label="Open rescue assistant"><span>✦</span><b>Ask for help</b></button>}
  </div>
}