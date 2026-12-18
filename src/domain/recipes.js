import catalog from '../data/defaultRecipes.json' with { type: 'json' }

export const recipes = catalog

const aliases = new Map([
  ['egg', 'telur'],
  ['eggs', 'telur'],
  ['rice', 'nasi'],
  ['mie', 'mi'],
  ['noodle', 'mi'],
  ['noodles', 'mi'],
  ['indomie', 'mi'],
  ['tempeh', 'tempe'],
  ['tofu', 'tahu'],
  ['cabe', 'cabai'],
  ['chili', 'cabai'],
  ['chilli', 'cabai'],
  ['chilies', 'cabai'],
  ['chicken', 'ayam'],
  ['spinach', 'bayam'],
  ['cheese', 'keju'],
  ['potato', 'kentang'],
  ['potatoes', 'kentang'],
  ['tomato', 'tomat'],
  ['tomatoes', 'tomat'],
  ['mushroom', 'jamur'],
  ['mushrooms', 'jamur'],
  ['sausage', 'sosis'],
  ['sausages', 'sosis'],
  ['corn', 'jagung']
])
const connectors = new Set(['dan', 'and', 'dengan', 'with'])

function tokens(text) {
  if (typeof text !== 'string') return []
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word && !connectors.has(word))
    .map((word) => aliases.get(word) ?? word)
}

function searchTerms(recipe) {
  const fields = [recipe.title, recipe.titleEn, recipe.desc, recipe.descEn]
  for (const values of [recipe.ingredients, recipe.ingredientsEn, recipe.keywords]) {
    if (Array.isArray(values)) fields.push(...values)
  }
  return new Set(fields.flatMap(tokens))
}

const index = new Map(recipes.map((recipe) => [recipe, searchTerms(recipe)]))

export function searchRecipes(list, query) {
  const words = tokens(query)
  return list.filter((recipe) => {
    if (!recipe || typeof recipe !== 'object') return false
    if (!words.length) return true
    const terms = index.get(recipe) ?? searchTerms(recipe)
    return words.every((word) => terms.has(word))
  })
}

export function recipePrice(recipe, region) {
  const currency = region?.currency
  const field = { IDR: 'costIdr', USD: 'costUsd', GBP: 'costGbp' }[currency]
  const amount = recipe?.[field]
  if (!Number.isFinite(amount) || amount < 0) return null
  const minor = amount * (currency === 'IDR' ? 1 : 100)
  const rounded = Math.round(minor)
  return Number.isSafeInteger(rounded) && Math.abs(minor - rounded) < 1e-8 ? rounded : null
}
