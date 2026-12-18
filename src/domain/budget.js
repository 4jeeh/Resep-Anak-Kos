import regionalData from '../data/regionalData.json' with { type: 'json' }
import { amountInput } from './inputs.js'

export const regions = regionalData.regions
const byId = new Map(regions.map((region) => [region.id, region]))

export function getRegion(id) {
  return byId.get(id) ?? regions[0]
}

// All prices and budgets are integer rupiah, cents or pence, including JSON metadata.
export function unit(region) {
  return region.currency === 'IDR' ? 1 : 100
}

export function money(amount, region, lang = 'id') {
  if (!Number.isSafeInteger(amount)) return '—'
  const digits = unit(region) === 1 ? 0 : 2
  const locale = digits === 0 && lang !== 'en' ? 'id-ID' : 'en-US'
  const value = (Math.abs(amount) / unit(region)).toLocaleString(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  })
  return (amount < 0 ? '−' : '') + region.currencySymbol + value
}

const eggs = ['egg-1', 'egg-2', 'egg-3']

export function inStock(stock, id) {
  if (!Array.isArray(stock)) return false
  if (!eggs.includes(id)) return stock.includes(id)
  return eggs.slice(eggs.indexOf(id)).some((key) => stock.includes(key))
}

export function toggleStock(stock, id) {
  const checked = inStock(stock, id)
  if (eggs.includes(id)) {
    const rest = stock.filter((key) => !eggs.includes(key))
    return checked ? rest : [...rest, id]
  }
  return checked ? stock.filter((key) => key !== id) : [...stock, id]
}

function localize(meal, lang, stock) {
  const english = lang === 'en'
  const items = meal.items.map(({ id, name, nameEn, price }) => ({
    id,
    name: english ? nameEn : name,
    price
  }))
  const cost = items.reduce((sum, item) => (inStock(stock, item.id) ? sum : sum + item.price), 0)
  const steps = (meal.steps ?? []).map(({ text, textEn, seconds }) => ({
    text: english ? textEn : text,
    seconds
  }))
  return {
    id: meal.id,
    title: english ? meal.titleEn : meal.title,
    place: (english ? meal.placeEn : meal.place) ?? '',
    cost,
    items,
    steps
  }
}

export function buyOptions(regionId, lang = 'id') {
  return (byId.get(regionId)?.buy ?? []).map((meal) => localize(meal, lang))
}

export function cookOptions(regionId, owned = [], lang = 'id') {
  return (byId.get(regionId)?.cook ?? []).map((meal) => localize(meal, lang, owned))
}

function pick(meals, budget, owned = []) {
  let bestMatch = -1
  let choice = null
  let minimum = null
  for (const meal of meals) {
    if (minimum === null || meal.cost < minimum) minimum = meal.cost
    if (meal.cost > budget) continue
    const matches =
      meal.cost === 0 ? Infinity : meal.items.filter((item) => inStock(owned, item.id)).length
    if (matches > bestMatch || (matches === bestMatch && meal.cost > choice.cost)) {
      bestMatch = matches
      choice = meal
    }
  }
  return { choice, minimum }
}

export function compareMeals(regionId, budget, owned = [], lang = 'id') {
  const limit = Number.isSafeInteger(budget) && budget >= 0 ? budget : -1
  const buy = pick(buyOptions(regionId, lang), limit)
  const cook = pick(cookOptions(regionId, owned, lang), limit, owned)
  return { buy: buy.choice, cook: cook.choice, minBuy: buy.minimum, minCook: cook.minimum }
}

const currencyMarks = {
  IDR: ['rp', 'rp.', 'idr', 'rupiah', 'k', 'rb', 'ribu'],
  USD: ['$', 'usd', 'dollar', 'dollars', 'bucks'],
  GBP: ['£', 'gbp', 'pound', 'pounds', 'quid']
}

function parseAmount(raw, thousand, region) {
  if (thousand) {
    if (!/^\d+(?:[.,]\d{1,2})?$/.test(raw)) return null
    const [whole, fraction = ''] = raw.split(/[.,]/)
    return amountInput(whole + fraction.padEnd(3, '0'), 1)
  }
  if (region.currency === 'IDR') return amountInput(raw.replace(/[.,]00$/, ''), 1)
  const grouped = /^\d{1,3}(?:,\d{3})+\.\d{1,2}$/.test(raw)
  return amountInput(grouped ? raw.replaceAll(',', '') : raw, 100)
}

function isBareBudget(before, raw, after, region) {
  if (!before && !after) return true
  if (/^\s*(eggs?|telur|butir|gram|g|kg|ml|menit|minutes?|porsi|bungkus)\b/.test(after)) return false
  if (/\b(budget|saldo|uang(ku)?|anggaran|maksimal|max|under)\s*[:=]?\s*$/.test(before)) return true
  if (/\bsisa\s*$/.test(before) && !/^\s*\p{L}/u.test(after)) return true
  return region.currency === 'IDR' && raw.replace(/[.,]/g, '').length >= 4
}

export function parseBudget(text, region) {
  if (typeof text !== 'string' || !Object.hasOwn(currencyMarks, region?.currency)) return null
  const input = text.trim().toLowerCase()
  if (/\d\s*(?:rb|ribu|k)?\s*(?:s\/d|sampai|to|[-−–—])\s*[$£]?\d/.test(input)) return null
  if (/\d[.,]{2,}\d/.test(input)) return null
  const pattern =
    /(?<![\p{L}\d])(?:(rp\.?|idr|usd|gbp|eur|[$£€])\s*)?(\d+(?:[.,]\d+)*)(?:\s*(rb|ribu|k|idr|rupiah|usd|dollars?|bucks|gbp|pounds?|quid|eur)\b)?(?![\p{L}\d])/gu
  const marks = currencyMarks[region.currency]
  let amount = null
  for (const match of input.matchAll(pattern)) {
    const [token, prefix, raw, suffix] = match
    const before = input.slice(0, match.index)
    const after = input.slice(match.index + token.length)
    if ((prefix && !marks.includes(prefix)) || (suffix && !marks.includes(suffix))) return null
    if (!prefix && !suffix && !isBareBudget(before, raw, after, region)) continue
    if (amount !== null || /[-−–—]\s*$/.test(before) || /^\s*[-−–—]\s*\d/.test(after)) return null
    const thousand = ['k', 'rb', 'ribu'].includes(suffix)
    amount = parseAmount(raw, thousand, region)
    if (!Number.isSafeInteger(amount)) return null
  }
  return amount
}
