import { getRegion, compareMeals, money, parseBudget, inStock } from './budget.js'
import { recipes, searchRecipes, recipePrice } from './recipes.js'

const forbidden =
  /\b(?:judi|judol|gacor|slot|narkoba|sabu|ganja|bom|racun|sianida|bunuh|cyanide|poison|bomb|gambling)\b/iu
const moneyWords =
  /[$£€]|\brp(?=\d|\.|\s)|\b(?:uang\w*|anggaran|biaya|harga|budget|saldo|idr|usd|gbp|rupiah|dollars?|pounds?|cost|price|cheap|murah|beli|buy)\b|\d\s*(?:k|rb|ribu)\b|\d{4}/iu
const technique =
  /\b(?:cara|caranya|bagaimana|gimana|tips?|kenapa|mengapa|supaya|agar|biar|how|why|when|should|can i)\b/iu
const notForTips =
  /https?:|www\.|AIza|AQ\.|\b(resep|recipe|menu|recommend|rekomendasi|masak apa|what can i (?:cook|make))\b/i

export function allowedText(text) {
  const normalized = text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[01345]/g, (digit) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's' })[digit])
  return !forbidden.test(text) && !forbidden.test(normalized)
}

export function isTipRequest(prompt, region) {
  return (
    allowedText(prompt) &&
    !moneyWords.test(prompt) &&
    parseBudget(prompt, region) === null &&
    technique.test(prompt) &&
    !notForTips.test(prompt)
  )
}

export function validTip(text) {
  return (
    typeof text === 'string' &&
    text.trim().length > 0 &&
    text.length <= 1600 &&
    !moneyWords.test(text) &&
    !notForTips.test(text) &&
    allowedText(text)
  )
}

export function recentHistory(history) {
  if (!Array.isArray(history)) return []
  const recent = []
  for (const message of history.slice(-10).reverse()) {
    const text = message?.parts?.[0]?.text
    if (message?.role !== (recent.length % 2 ? 'user' : 'model') || typeof text !== 'string') break
    if (
      !text.trim() ||
      message.isDefaultWelcome ||
      moneyWords.test(text) ||
      notForTips.test(text) ||
      !allowedText(text)
    )
      break
    recent.unshift({ role: message.role, parts: [{ text: text.trim().slice(0, 300) }] })
  }
  if (recent.length % 2) recent.shift()
  return recent
}

// Only subtract food explicitly stated as available in sufficient quantity.
function ownedItems(prompt) {
  const text = prompt.toLowerCase()
  if (
    /\b(tidak|belum|tak|tanpa|habis|kecuali|nggak|gak|ga|no|not|without|don't|need|butuh|beli)\b/.test(
      text
    )
  )
    return []
  const prefix = /\b(?:punya|ada|stok|tersedia|have|got)\s+/
  const stocks = []
  const words = text.split(prefix).slice(1)
  for (const phrase of words) {
    const egg = phrase.match(/^(?:([123])\s*(?:butir\s*)?|(?:sebutir|satu|an|one)\s+)(?:telur|eggs?)\b/)
    if (egg) {
      for (let n = 1; n <= Number(egg[1] || 1); n++) stocks.push('egg-' + n)
    }
    if (
      /^(?:(?:1|satu)\s*(?:bungkus\s*)?|sebungkus\s+)(?:mie?|indomie)\b|^(?:one|1) pack of (?:instant )?noodles\b/.test(
        phrase
      )
    ) {
      stocks.push('noodle-1')
    }
  }
  return stocks
}

function budgetReply(prompt, region, budget, lang, stock) {
  const en = lang === 'en'
  const unavailable =
    /\b(?:habis|tanpa|kosong|tidak ada|tak ada|nggak ada|gak ada|ga ada|no|without|out of|ran out|don't have)\b/i.test(
      prompt
    )
  let owned = [...stock, ...ownedItems(prompt)]
  if (unavailable) {
    const egg = /\b(?:telur|eggs?)\b/i.test(prompt)
    const noodle = /\b(?:mie?|noodles?|indomie)\b/i.test(prompt)
    if (egg && !noodle) owned = stock.filter((id) => !/^egg-\d$/.test(id))
    else if (noodle && !egg) owned = stock.filter((id) => id !== 'noodle-1')
    else owned = []
  }
  const { buy, cook, minBuy, minCook } = compareMeals(region.id, budget, owned, lang)
  const format = (value) => money(value, region, lang)
  const lines = [region.shortName + ' · ' + format(budget)]
  if (!buy && !cook) {
    lines.push(
      en ? 'No listed meal fits this budget yet.' : 'Belum ada menu yang sesuai dengan anggaran ini.'
    )
  }
  for (const [choice, minimum, label] of [
    [buy, minBuy, en ? 'Buy' : 'Beli'],
    [cook, minCook, en ? 'Cook' : 'Masak']
  ]) {
    if (choice) {
      lines.push(
        label +
          ' · ' +
          choice.title +
          ' — ' +
          format(choice.cost) +
          (en ? ', left ' : ', sisa ') +
          format(budget - choice.cost)
      )
    } else if (minimum !== null) {
      lines.push(label + (en ? ' · short by ' : ' · kurang ') + format(minimum - budget))
    }
  }
  if (cook) {
    const available = cook.items.filter((item) => inStock(owned, item.id))
    if (available.length)
      lines.push((en ? 'On hand: ' : 'Sudah ada: ') + available.map((item) => item.name).join(', '))
    lines.push(cook.steps.map((step) => step.text).join(' '))
  } else {
    lines.push(
      en
        ? 'Mark what you have in Budget to check the remaining cost.'
        : 'Centang bahan di halaman Anggaran untuk menghitung sisa belanja.'
    )
  }
  return lines.join('\n\n')
}

const filler = new Set(
  (
    'saya aku punya ada di kos sisa cuma hanya bahan masak apa bisa bikin dari dengan satu butir ' +
    'bungkus buat yang tolong carikan rekomendasi menu resep untuk enak mudah dan cara gimana bagaimana memasak merebus membuat menggoreng ' +
    'what i have just a an can make cook recipe with in my dorm only one two and ingredients please how do boil fry'
  ).split(' ')
)

function findRecipe(prompt, region, limit) {
  const words = prompt
    .toLowerCase()
    .match(/\p{L}+/gu)
    ?.filter((word) => !filler.has(word))
  if (!words?.length) return null
  const matches = searchRecipes(recipes, words.join(' ')).filter((recipe) => {
    if (limit == null) return true
    const price = recipePrice(recipe, region)
    return price !== null && price <= limit
  })
  return matches.find((item) => item.region === region.id) ?? matches[0]
}

export function localReply({ prompt, regionId, lang = 'id', owned = [], budget: limit }) {
  const en = lang === 'en'
  const region = getRegion(regionId)
  if (!allowedText(prompt))
    return en ? 'Please ask about food or cooking.' : 'Coba tanya tentang bahan atau cara memasak.'
  const budget = parseBudget(prompt, region)
  if (budget !== null) return budgetReply(prompt, region, budget, lang, owned)
  if (moneyWords.test(prompt)) {
    return (en ? 'Enter one amount in ' : 'Tulis satu nominal dalam ') + region.currency + '.'
  }
  const match = findRecipe(prompt, region, limit)
  if (!match) {
    if (limit != null)
      return en
        ? 'No matching recipe up to ' +
            money(limit, region, lang) +
            '. Try fewer ingredients or change the budget.'
        : 'Belum ada resep yang cocok sampai ' +
            money(limit, region, lang) +
            '. Coba kurangi bahan atau ubah anggaran.'
    return en
      ? 'No matching local recipe. Try “rice, egg” or enter your budget.'
      : 'Belum ada resep yang cocok. Coba tulis “nasi, telur” atau masukkan anggaranmu.'
  }
  const price = recipePrice(match, region)
  const heading = [
    en ? match.titleEn : match.title,
    price === null ? null : money(price, region, lang),
    match.cookTimeMinutes + (en ? ' min' : ' menit')
  ].filter(Boolean)
  return [
    heading.join(' · '),
    (en ? match.ingredientsEn : match.ingredients).join(', '),
    (en ? match.stepsEn : match.steps).join(' ')
  ].join('\n\n')
}
