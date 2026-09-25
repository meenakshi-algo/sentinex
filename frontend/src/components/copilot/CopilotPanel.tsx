import { useEffect, useRef, useState } from 'react'
import { BrandMark } from '../brand/BrandMark'
import { api } from '../../api/client'
import { IconSend } from '../icons/Icons'
import './CopilotPanel.css'

interface ChatMessage {
  id: number
  role: 'user' | 'assistant'
  text: string
}

const SUGGESTIONS = [
  'What is driving expected annual loss?',
  'Where should we invest next?',
  'Which findings are most material?',
]

export default function CopilotPanel() {
  const [open, setOpen] = useState(false)
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const idRef = useRef(0)

  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, loading, open])

  const ask = async (raw: string) => {
    const q = raw.trim()
    if (!q || loading) return
    const userMsg: ChatMessage = { id: ++idRef.current, role: 'user', text: q }
    setMessages((prev) => [...prev, userMsg])
    setQuestion('')
    setLoading(true)
    try {
      const res = await api.askCopilot(q)
      setMessages((prev) => [
        ...prev,
        { id: ++idRef.current, role: 'assistant', text: res.answer },
      ])
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        {
          id: ++idRef.current,
          role: 'assistant',
          text: e instanceof Error ? e.message : 'Copilot request failed. Try again.',
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button
        className={`copilot-fab${open ? ' copilot-fab--open' : ''}`}
        onClick={() => setOpen(!open)}
        aria-label={open ? 'Close Sentinex chatbot' : 'Open Sentinex chatbot'}
        aria-expanded={open}
      >
        {open ? '×' : <BrandMark size={22} alt="" />}
      </button>

      {open && (
        <section className="copilot-panel" aria-label="Sentinex chatbot">
          <header className="copilot-panel__header">
            <div className="copilot-panel__brand">
              <BrandMark size={22} />
              <div>
                <div className="copilot-panel__kicker">Sentinex</div>
                <div className="copilot-panel__title">Risk chatbot</div>
              </div>
            </div>
            <button className="copilot-panel__close" onClick={() => setOpen(false)} aria-label="Close chatbot">
              ×
            </button>
          </header>
          <p className="copilot-panel__hint">
            Ask about expected loss, drivers, controls, and recommended spend. Answers are grounded in live platform data.
          </p>

          <div className="copilot-panel__messages" ref={listRef}>
            {messages.length === 0 && !loading && (
              <div className="copilot-panel__empty">
                <p>Start with a question, or pick a prompt:</p>
                <div className="copilot-panel__suggestions">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} type="button" onClick={() => ask(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m) => (
              <div key={m.id} className={`copilot-bubble copilot-bubble--${m.role}`}>
                <span className="copilot-bubble__role">{m.role === 'user' ? 'You' : 'Sentinex'}</span>
                {m.text}
              </div>
            ))}
            {loading && <div className="copilot-bubble copilot-bubble--assistant">Analysing live risk data…</div>}
          </div>

          <form
            className="copilot-panel__input-row"
            onSubmit={(e) => {
              e.preventDefault()
              void ask(question)
            }}
          >
            <input
              type="text"
              placeholder="Ask about ALE, drivers, compliance…"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={loading}
            />
            <button className="btn btn--primary" type="submit" disabled={loading || !question.trim()} aria-label="Send">
              <IconSend size={14} />
            </button>
          </form>
        </section>
      )}
    </>
  )
}
