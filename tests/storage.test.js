import test from 'node:test'
import assert from 'node:assert/strict'
import { readList, writeList, isMessage, isRecipe, cookie } from '../src/storage/local.js'
import { amountInput, secondsLeft } from '../src/domain/inputs.js'

function store(initial) {
  const values = new Map(Object.entries(initial))
  return {
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => values.set(k, v),
    removeItem: (k) => values.delete(k)
  }
}

test('corrupt region cookie and partially invalid chats recover without losing original data', () => {
  assert.equal(cookie('user_region', 'user_region=%xx'), null)
  const message = { role: 'user', parts: [{ text: 'telur' }] }
  const broken = JSON.stringify([null, { role: 'model', parts: [{}] }, message])
  const db = store({ dukun_chat: broken })
  assert.deepEqual(readList('dukun_chat', isMessage, db), [message])
  writeList('dukun_chat', [message], isMessage, db)
  assert.equal(db.getItem('dukun_chat.backup'), broken)
})

test('valid legacy recipes load, malformed fields cannot reach render', () => {
  const original = {
    id: 'custom-1',
    title: 'Nasi',
    ingredients: ['nasi'],
    costIdr: 3000,
    steps: ['Siapkan nasi']
  }
  assert.ok(isRecipe(original))
  for (const bad of [
    { ingredients: 2 },
    { stepsEn: [null] },
    { costUsd: 'bad' },
    { title: {} },
    { desc: {} }
  ]) {
    assert.equal(isRecipe({ ...original, ...bad }), false)
  }
  const db = store({ custom_recipes: '{broken' })
  assert.deepEqual(readList('custom_recipes', isRecipe, db), [])
  db.setItem = () => {
    throw new Error('full')
  }
  assert.throws(() => writeList('custom_recipes', [original], isRecipe, db), /full/)
  assert.equal(db.getItem('custom_recipes'), '{broken')
})

test('numeric field preserves zero and cents, rejects negatives and bad grouping', () => {
  for (const [raw, unit, want] of [
    ['5.000', 1, 5000],
    ['12,000', 1, 12000],
    ['2.51', 100, 251],
    ['0', 1, 0],
    ['12.50', 1, null],
    ['-1', 1, null],
    ['1e3', 1, null],
    ['', 100, null],
    ['3.245', 100, null]
  ]) {
    assert.equal(amountInput(raw, unit), want)
  }
})

test('timer recomputes remaining time from a deadline even after suspension', () => {
  assert.equal(secondsLeft(180000, 60500), 120)
  assert.equal(secondsLeft(180000, 195000), 0)
})
