const text = (value) => typeof value === 'string'
const strings = (value) => Array.isArray(value) && value.every(text)
export const isMessage = (value) =>
  !!value &&
  ['user', 'model'].includes(value.role) &&
  Array.isArray(value.parts) &&
  text(value.parts[0]?.text) &&
  !!value.parts[0].text.trim()

export function isRecipe(value) {
  return (
    !!value &&
    text(value.id) &&
    !!value.id &&
    text(value.title) &&
    !!value.title.trim() &&
    strings(value.steps) &&
    value.steps.length > 0 &&
    ['titleEn', 'region', 'regionLabel', 'desc', 'descEn', 'equipment', 'equipmentEn'].every(
      (k) => value[k] == null || text(value[k])
    ) &&
    ['ingredients', 'ingredientsEn', 'stepsEn', 'keywords'].every(
      (k) => value[k] == null || strings(value[k])
    ) &&
    ['costIdr', 'costUsd', 'costGbp', 'cookTimeMinutes'].every(
      (k) => value[k] == null || (Number.isFinite(value[k]) && value[k] >= 0)
    )
  )
}

export function cookie(name, data = document.cookie) {
  const item = data.split(/;\s*/).find((v) => v.startsWith(name + '='))
  if (!item) return null
  try {
    return decodeURIComponent(item.slice(name.length + 1))
  } catch (error) {
    if (error instanceof URIError) return null
    throw error
  }
}

export function preference(key) {
  try {
    return cookie(key) || localStorage.getItem(key)
  } catch (error) {
    if (error.name === 'SecurityError') return null
    throw error
  }
}

export function remember(key, value) {
  document.cookie = key + '=' + encodeURIComponent(value) + '; path=/; max-age=31536000; SameSite=Lax'
  localStorage.setItem(key, value)
}

function decodeList(raw) {
  try {
    const list = JSON.parse(raw)
    return Array.isArray(list) ? list : null
  } catch (error) {
    if (error instanceof SyntaxError) return null
    throw error
  }
}

export function readList(key, validate, db) {
  try {
    const list = decodeList((db ?? localStorage).getItem(key))
    return list?.filter(validate) ?? []
  } catch (error) {
    if (error.name === 'SecurityError') return []
    throw error
  }
}

export function writeList(key, items, validate, db = localStorage) {
  if (!items.every(validate)) throw new TypeError('Invalid ' + key)
  const raw = db.getItem(key)
  if (raw && !decodeList(raw)?.every(validate)) {
    let backup = key + '.backup'
    if (db.getItem(backup) !== null) backup += '.' + Date.now()
    db.setItem(backup, raw)
  }
  db.setItem(key, JSON.stringify(items))
}

export function saveRecipes(items) {
  const before = localStorage.getItem('my_recipes')
  writeList(
    'my_recipes',
    items.map((item) => item.id),
    text
  )
  try {
    writeList('custom_recipes', items, isRecipe)
  } catch (error) {
    if (before == null) localStorage.removeItem('my_recipes')
    else localStorage.setItem('my_recipes', before)
    throw error
  }
}
