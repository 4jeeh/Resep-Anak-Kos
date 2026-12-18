import test from 'node:test'
import assert from 'node:assert/strict'
import catalog from '../src/data/defaultRecipes.json' with { type: 'json' }

test('the catalog retains original IDs and usable bilingual instructions', () => {
  assert.equal(new Set(catalog.map((r) => r.id)).size, catalog.length)
  for (let id = 1; id <= 115; id++) {
    const recipe = catalog.find((r) => r.id === String(id))
    assert.ok(recipe, 'Missing recipe ' + id)
    assert.ok(Number.isInteger(recipe.cookTimeMinutes) && recipe.cookTimeMinutes > 0)
    for (const key of ['title', 'desc', 'equipment']) {
      assert.ok(recipe[key]?.trim() && recipe[key + 'En']?.trim(), key + ' in ' + id)
    }
    for (const key of ['ingredients', 'steps']) {
      assert.ok(recipe[key].length >= 2)
      assert.equal(recipe[key].length, recipe[key + 'En'].length)
      assert.ok([...recipe[key], ...recipe[key + 'En']].every((s) => s.trim()))
    }
  }
})

test('cooking steps are dish-specific in both languages', () => {
  for (const key of ['steps', 'stepsEn']) {
    const endings = catalog.map((recipe) => recipe[key].slice(-2).join(' '))
    assert.equal(new Set(endings).size, endings.length)
  }
  const mac = catalog.find((r) => r.id === '86')
  assert.match(mac.stepsEn.join(' '), /microwave/i)
  assert.doesNotMatch(mac.stepsEn.join(' '), /saut[eé]|fry/i)
  assert.doesNotMatch(mac.ingredientsEn.join(' '), /makaroni|keju|susu/i)
})

import { recipes, searchRecipes, recipePrice } from '../src/domain/recipes.js'

test('search requires every ingredient, independently of order and language', () => {
  const list = [
    { id: 'a', title: 'Piring A', ingredients: ['1 butir telur', '1 mangkuk nasi'] },
    { id: 'b', title: 'Piring B', ingredientsEn: ['2 eggs', 'rice'] },
    { id: 'c', title: 'Piring C', ingredients: ['nasi'] }
  ]
  assert.deepEqual(searchRecipes(list, '  telur, NASI!  '), list.slice(0, 2))
  assert.deepEqual(searchRecipes(list, 'rice and egg'), list.slice(0, 2))
  assert.deepEqual(searchRecipes(list, 'nasi + tempe'), [])
  assert.deepEqual(searchRecipes(list, ''), list)
  assert.ok(searchRecipes(recipes, 'telur, nasi').length >= 6)
  assert.ok(searchRecipes(recipes, 'mie dok-dok').some((r) => r.id === '2'))
})

test('legacy recipe text is searchable without treating partial words as ingredients', () => {
  const item = { title: 'Tempe orek', desc: 'Dengan cabai dan kecap' }
  assert.deepEqual(searchRecipes([item], 'Cabe, tempeh'), [item])
  assert.deepEqual(
    searchRecipes([{ title: 'Rice cooker', ingredients: ['price', 'eggplant'] }], 'egg'),
    []
  )
  assert.deepEqual(searchRecipes([null, { id: 'x', ingredients: 3 }], 'tempe'), [])
})

test('prices use minor units of the selected currency without relabeling dollars', () => {
  const legacy = { costIdr: 7200, costUsd: 1.15 }
  assert.equal(recipePrice(legacy, { currency: 'IDR' }), 7200)
  assert.equal(recipePrice(legacy, { currency: 'USD' }), 115)
  assert.equal(recipePrice(legacy, { currency: 'GBP' }), null)
  assert.equal(recipePrice({ costGbp: 1.75 }, { currency: 'GBP' }), 175)
  assert.equal(recipePrice(legacy, { currency: 'EUR' }), null)
  for (const costIdr of [null, NaN, false, '', '2000', -2, 10.7, Infinity]) {
    assert.equal(recipePrice({ costIdr }, { currency: 'IDR' }), null)
  }
  for (const recipe of recipes.filter((r) => r.region === 'uk_eu')) {
    assert.ok(recipePrice(recipe, { currency: 'GBP' }) > 0)
  }
})
