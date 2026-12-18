import { useState, useEffect, useRef } from 'react'
import { Send, Trash2 } from 'lucide-react'
import { askChef } from '../services/chef.js'
import { isMessage, readList, writeList } from '../storage/local.js'
import { Dialog, Heading } from '../ui/Controls.jsx'

function reasonText(reason, en) {
  if (reason === 'invalid-key') return en ? 'Check your API key.' : 'Periksa kunci API.'
  if (reason === 'rate-limited')
    return en ? 'Request limit reached. Try later.' : 'Batas permintaan tercapai. Coba lagi nanti.'
  if (reason === 'no-key') return en ? 'No server key set.' : 'Kunci server belum diatur.'
  return en
    ? 'Gemini unavailable. Using local recipes.'
    : 'Gemini tidak tersedia. Jawaban memakai katalog lokal.'
}

export default function Chat({ en, region, lang, ai, offline, owned, budget, format, settings }) {
  const [messages, set] = useState(() =>
    readList('dukun_chat', isMessage).filter((m) => !m.isDefaultWelcome)
  )
  const [input, edit] = useState('')
  const [busy, wait] = useState(false)
  const [warning, warn] = useState(false)
  const [failure, fail] = useState(false)
  const [confirm, ask] = useState(false)
  const pending = useRef(null)
  const log = useRef(null)
  useEffect(() => () => pending.current?.abort(), [])
  useEffect(() => {
    log.current.scrollTop = log.current.scrollHeight
  }, [messages, busy])
  function update(list) {
    set(list)
    try {
      writeList('dukun_chat', list, isMessage)
      warn(false)
    } catch {
      warn(true)
    }
  }
  async function submit(value) {
    const prompt = value.trim()
    if (!prompt || busy) return
    const request = new AbortController()
    pending.current = request
    const next = [...messages, { role: 'user', parts: [{ text: prompt }] }]
    fail(false)
    wait(true)
    edit('')
    set(next)
    try {
      const answer = await askChef({
        prompt,
        owned,
        budget,
        regionId: region.id,
        lang,
        allowAI: ai.enabled && !offline,
        byokKey: ai.key,
        history: messages.slice(-10),
        signal: request.signal
      })
      if (!request.signal.aborted)
        update([
          ...next,
          {
            role: 'model',
            parts: [{ text: answer.reply }],
            source: answer.source,
            reason: answer.reason
          }
        ])
    } catch {
      if (!request.signal.aborted) {
        set(messages)
        fail(true)
        edit(prompt)
      }
    } finally {
      if (!request.signal.aborted) wait(false)
    }
  }
  return (
    <section className="library chat">
      <div className="row">
        <Heading>{en ? 'Ask about cooking' : 'Tanya dapur'}</Heading>
        <button className="link danger" disabled={!messages.length || busy} onClick={() => ask(true)}>
          {en ? 'Clear' : 'Bersihkan'}
        </button>
      </div>
      <div className="row muted">
        <span>
          {ai.enabled && !offline
            ? en
              ? 'Cooking tips via Gemini'
              : 'Tips memasak via Gemini'
            : en
              ? 'Local catalog'
              : 'Katalog lokal'}{' '}
          · {region.shortName}
        </span>
        <button className="link" onClick={settings}>
          {en ? 'Settings' : 'Pengaturan'}
        </button>
      </div>
      <div
        ref={log}
        role="log"
        aria-label={en ? 'Chat history' : 'Riwayat obrolan'}
        className="messages"
        tabIndex={0}
      >
        {!messages.length && (
          <>
            <h2>{en ? 'What do you have in the kitchen?' : 'Ada bahan apa di kos?'}</h2>
            <p>
              {en
                ? 'Enter your ingredients or a budget.'
                : 'Tulis bahan yang ada atau uang yang bisa kamu pakai.'}
            </p>
            {[
              format(budget),
              en ? 'Rice and egg' : 'Nasi dan telur',
              en ? 'Tofu and soy sauce' : 'Tahu dan kecap'
            ].map((q) => (
              <button key={q} className="link" onClick={() => submit(q)}>
                {q}
              </button>
            ))}
          </>
        )}
        {messages.map((m, i) => (
          <div key={i} className={'message ' + m.role}>
            <div className="row">
              <strong>
                {m.role === 'user'
                  ? en
                    ? 'You'
                    : 'Kamu'
                  : m.source === 'gemini'
                    ? 'Gemini'
                    : m.source === 'local'
                      ? en
                        ? 'Local catalog'
                        : 'Katalog lokal'
                      : en
                        ? 'Assistant'
                        : 'Asisten'}
              </strong>
              <button
                className="icon danger"
                onClick={() => update(messages.filter((_, j) => j !== i))}
                disabled={busy}
                aria-label={(en ? 'Delete message ' : 'Hapus pesan ') + (i + 1)}
              >
                <Trash2 size={17} />
              </button>
            </div>
            {m.reason && <p className="danger">{reasonText(m.reason, en)}</p>}
            <p>{m.parts[0].text}</p>
          </div>
        ))}
        {busy && <p role="status">{en ? 'Looking for an answer…' : 'Mencari jawaban…'}</p>}
      </div>
      {warning && <p role="alert">{en ? 'Chat could not be saved.' : 'Riwayat gagal disimpan.'}</p>}
      {failure && (
        <p role="alert">{en ? 'Could not answer. Try again.' : 'Belum bisa menjawab. Coba lagi.'}</p>
      )}
      <form
        className="inline-row"
        onSubmit={(e) => {
          e.preventDefault()
          submit(input)
        }}
      >
        <input
          aria-label={en ? 'Message' : 'Pesan'}
          placeholder={en ? 'Ask about ingredients or prices' : 'Tanya bahan atau biaya'}
          value={input}
          maxLength={500}
          onChange={(e) => edit(e.target.value)}
        />
        <button className="action" disabled={busy || !input.trim()} aria-label={en ? 'Send' : 'Kirim'}>
          <Send size={20} />
        </button>
      </form>
      {confirm && (
        <Dialog
          title={en ? 'Clear chat history?' : 'Hapus riwayat obrolan?'}
          en={en}
          onClose={() => ask(false)}
        >
          <div className="row">
            <button className="link" onClick={() => ask(false)}>
              {en ? 'Cancel' : 'Batal'}
            </button>
            <button
              className="link danger"
              onClick={() => {
                update([])
                ask(false)
              }}
            >
              {en ? 'Clear chat' : 'Hapus semua'}
            </button>
          </div>
        </Dialog>
      )}
    </section>
  )
}
