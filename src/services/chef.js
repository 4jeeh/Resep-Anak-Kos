import { getRegion } from '../domain/budget.js'
import { allowedText, isTipRequest, localReply, recentHistory, validTip } from '../domain/chat.js'
import { validKey } from '../domain/key.js'

const reasons = new Set([
  'invalid-key',
  'no-key',
  'rate-limited',
  'invalid-response',
  'timeout',
  'unavailable'
])
const bytes = new TextEncoder()
function payload(body) {
  const history = body.history
  let encoded = JSON.stringify(body)
  while (history?.length && bytes.encode(encoded).byteLength > 16384) {
    history.splice(0, 2)
    encoded = JSON.stringify(body)
  }
  return bytes.encode(encoded).byteLength <= 16384 ? encoded : null
}

async function send(body, fallback, signal) {
  if (body.customApiKey && !validKey(body.customApiKey)) return { ...fallback, reason: 'invalid-key' }
  const encoded = payload(body)
  if (!encoded) return { ...fallback, reason: 'unavailable' }

  try {
    const timeout = AbortSignal.timeout(12000)
    const response = await fetch('/api/chef', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      redirect: 'error',
      cache: 'no-store',
      credentials: 'omit',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      body: encoded
    })
    if (response.status === 429) return { ...fallback, reason: 'rate-limited' }
    if (!response.ok) return { ...fallback, reason: 'unavailable' }
    const data = await response.json()
    if (data?.ok && data.source === 'local') {
      return reasons.has(data.reason) ? { ...fallback, reason: data.reason } : fallback
    }
    if (data?.ok && data.source === 'gemini') {
      if (body.mode === 'moderate' && typeof data.safe === 'boolean')
        return { safe: data.safe, source: 'gemini' }
      if (body.mode === 'chat' && validTip(data.reply)) {
        return { reply: data.reply.trim(), source: 'gemini' }
      }
    }
    return { ...fallback, reason: 'invalid-response' }
  } catch (error) {
    signal?.throwIfAborted()
    if (error.name === 'TimeoutError') return { ...fallback, reason: 'timeout' }
    return { ...fallback, reason: error instanceof SyntaxError ? 'invalid-response' : 'unavailable' }
  }
}

export async function askChef({
  prompt,
  regionId = 'jogja_solo',
  lang = 'id',
  owned,
  budget,
  history,
  byokKey = '',
  signal,
  allowAI = false
}) {
  signal?.throwIfAborted()
  const fallback = { reply: localReply({ prompt, regionId, lang, owned, budget }), source: 'local' }
  if (!allowAI || !isTipRequest(prompt, getRegion(regionId))) return fallback
  return send(
    {
      mode: 'chat',
      prompt,
      region: regionId,
      lang,
      history: recentHistory(history),
      customApiKey: byokKey,
      allowAI: true
    },
    fallback,
    signal
  )
}

export async function moderateRecipe({
  title,
  desc = '',
  steps = '',
  byokKey = '',
  signal,
  allowAI = false
}) {
  signal?.throwIfAborted()
  const safe = allowedText([title, desc, steps].join(' '))
  const fallback = { safe, source: 'local' }
  if (!safe || !allowAI) return fallback
  return send(
    {
      mode: 'moderate',
      recipePayload: { title, desc, steps: Array.isArray(steps) ? steps.join('\n') : steps },
      customApiKey: byokKey,
      allowAI: true
    },
    fallback,
    signal
  )
}
