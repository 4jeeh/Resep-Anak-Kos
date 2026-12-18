import { compareMeals, getRegion, money, unit, inStock } from '../src/domain/budget.js'
import { allowedText, isTipRequest, localReply } from '../src/domain/chat.js'
import { validKey } from '../src/domain/key.js'
import { requestGemini } from './gemini.js'
import { checkLimit } from './limit.js'

const MAX_BYTES = 16 * 1024
const json = (body, status = 200) =>
  Response.json(body, {
    status,
    headers: { 'cache-control': 'no-store' }
  })
const error = (status, reason) => json({ ok: false, reason }, status)

async function readBody(request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return error(403, 'cross-site')
  if (!/^application\/json(?:;|$)/i.test(request.headers.get('content-type') ?? '')) {
    return error(415, 'invalid-content-type')
  }
  if (Number(request.headers.get('content-length')) > MAX_BYTES) return error(413, 'too-large')
  if (!request.body) return error(400, 'invalid-json')
  const reader = request.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  try {
    let bytes = 0
    let text = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > MAX_BYTES) return error(413, 'too-large')
      text += decoder.decode(value, { stream: true })
    }
    const body = JSON.parse(text + decoder.decode())
    return body && typeof body === 'object' && !Array.isArray(body) ? body : error(400, 'invalid-json')
  } catch {
    return error(400, 'invalid-json')
  } finally {
    reader.releaseLock()
  }
}

function cleanRecipe(input) {
  const { title, desc = '', steps = '' } = input ?? {}
  if (![title, desc, steps].every((field) => typeof field === 'string')) return null
  if (!title.trim() || title.length > 120 || desc.length > 500 || steps.length > 3000) return null
  return { title, desc, steps }
}

function gacha(body, region, lang) {
  // Existing HTTP clients send whole currency units, including fractional USD/GBP.
  const raw = body.budget
  if (!Number.isFinite(raw) || raw < 0) return null
  const budget = Math.round(raw * unit(region))
  if (!Number.isSafeInteger(budget) || budget / unit(region) !== raw) return null
  const owned = Array.isArray(body.owned) ? body.owned : []
  const { buy, cook, minBuy, minCook } = compareMeals(region.id, budget, owned, lang)
  const en = lang === 'en'
  const format = (amount) => money(amount, region, lang)
  function option(meal, cooking) {
    if (!meal) return null
    const label = cooking ? (en ? 'Cook' : 'Masak') : en ? 'Buy' : 'Beli'
    const lines = meal.items.map((item) => {
      const available = cooking && inStock(owned, item.id)
      return item.name + ' (' + (available ? (en ? 'on hand' : 'sudah ada') : format(item.price)) + ')'
    })
    return {
      ...meal,
      label,
      breakdown: lines.join(' + ') + ' = ' + format(meal.cost),
      steps: meal.steps.map((step) => step.text).join(' ')
    }
  }
  return {
    regionId: region.id,
    regionName: en ? region.nameEn : region.name,
    shortName: region.shortName,
    budgetFormatted: format(budget),
    currency: region.currency,
    minBuy,
    minCook,
    optionA: option(buy, false),
    optionB: option(cook, true)
  }
}

export function createHandler(env, send) {
  const buckets = new Map()
  return async (request, address = 'unknown') => {
    const body = await readBody(request)
    if (body instanceof Response) return body
    const { mode = 'chat', region: regionId = 'jogja_solo', lang = 'id', customApiKey = '' } = body
    const region = getRegion(regionId)
    if (region.id !== regionId || !['id', 'en'].includes(lang))
      return error(400, 'invalid-region-or-language')
    if (body.allowAI !== undefined && typeof body.allowAI !== 'boolean')
      return error(400, 'invalid-consent')
    if (customApiKey !== '' && !validKey(customApiKey)) return error(400, 'invalid-key')

    const input = { mode, lang }
    let local
    let canUseAI = false
    if (mode === 'gacha') {
      local = gacha(body, region, lang)
      if (!local) return error(400, 'invalid-budget')
    } else if (mode === 'moderate') {
      const recipe = cleanRecipe(body.recipePayload)
      if (!recipe) return error(400, 'invalid-recipe')
      input.recipePayload = recipe
      local = { safe: allowedText(Object.values(recipe).join(' ')) }
      canUseAI = local.safe && body.allowAI === true
    } else if (mode === 'chat') {
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : ''
      if (
        !prompt ||
        prompt.length > 800 ||
        (body.history !== undefined && !Array.isArray(body.history))
      ) {
        return error(400, 'invalid-prompt')
      }
      input.prompt = prompt
      input.history = body.history
      local = {
        reply: localReply({ prompt, regionId, lang, owned: Array.isArray(body.owned) ? body.owned : [] })
      }
      canUseAI = body.allowAI === true && isTipRequest(prompt, region)
    } else return error(400, 'invalid-mode')

    const fallback = { ok: true, source: 'local', ...local }
    const id = (customApiKey ? 'personal:' : 'public:') + address
    const seconds = checkLimit(buckets, id, customApiKey ? 20 : 5)
    if (seconds)
      return json({ ...fallback, reason: 'rate-limited', rateLimited: true, resetInSeconds: seconds })
    if (!canUseAI) return json(fallback)
    const key = customApiKey || env.GEMINI_API_KEY?.trim()
    if (!key) return json({ ...fallback, reason: 'no-key' })
    if (!validKey(key)) return json({ ...fallback, reason: 'invalid-key' })
    const result = await requestGemini(input, key, env.GEMINI_MODEL, request.signal, send)
    if (result.reason) return json({ ...fallback, reason: result.reason })
    return json({ ok: true, source: 'gemini', ...result })
  }
}
