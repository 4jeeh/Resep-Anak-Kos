import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  buyOptions,
  compareMeals,
  cookOptions,
  getRegion,
  money,
  parseBudget,
  regions,
  unit
} from '../src/domain/budget.js'

const jogja = 'jogja_solo'
const idr = getRegion(jogja)
const usd = getRegion('us_na')
const gbp = getRegion('uk_eu')

test('Jogja Rp5.000 tidak cukup untuk paket utuh tanpa stok', () => {
  assert.deepEqual(compareMeals(jogja, 5000), {
    buy: null,
    cook: null,
    minBuy: 7000,
    minCook: 6000
  })
})

test('Jogja tetap memakai paket yang cukup meski nominal melewati rentang lama', () => {
  for (const [amount, buyCost, cookCost] of [
    [5999, null, null],
    [6000, null, 6000],
    [6999, null, 6000],
    [7000, 7000, 6000],
    [8001, 7000, 8000],
    [11499, 7000, 8000],
    [11500, 11500, 8000],
    [12000, 11500, 8000],
    [12001, 11500, 8000]
  ]) {
    const { buy, cook } = compareMeals(jogja, amount)
    assert.equal(buy?.cost ?? null, buyCost)
    assert.equal(cook?.cost ?? null, cookCost)
  }
})

test('stok hanya mengurangi belanja bahan yang jumlahnya sudah terpenuhi', () => {
  const result = compareMeals(jogja, 5000, ['egg-1', 'egg-1', 'invalid'])
  assert.equal(result.buy, null)
  assert.equal(result.cook.cost, 4000)
  assert.equal(result.minCook, 4000)
  assert.equal(result.minBuy, 7000)
  assert.deepEqual(
    result.cook.items.map((item) => item.price),
    [3500, 2000, 500]
  )
  const owned = result.cook.items.map((item) => item.id)
  assert.equal(compareMeals(jogja, 0, owned).cook.cost, 0)
  assert.equal(compareMeals(jogja, 0).cook, null)
  assert.equal(compareMeals(jogja, 12000, ['egg-1']).cook.cost, 6000)
  assert.equal(compareMeals(jogja, 12000, ['egg-1']).buy.cost, 11500)
  assert.equal(compareMeals(jogja, 5000, 'egg-1').cook, null)
})

test('wilayah tidak valid dan input rusak tidak menaikkan anggaran', () => {
  assert.equal(getRegion('unknown').id, jogja)
  assert.deepEqual(compareMeals('unknown', 50000), {
    buy: null,
    cook: null,
    minBuy: null,
    minCook: null
  })
  for (const invalid of [null, -1, undefined, Infinity, NaN, 8000.01, '12000', [], 2 ** 54]) {
    const { buy, cook } = compareMeals(jogja, invalid)
    assert.equal(buy, null)
    assert.equal(cook, null)
  }
})

test('mata uang ditentukan oleh wilayah dan sen atau penny dipertahankan', () => {
  assert.equal(unit(idr), 1)
  assert.equal(unit(usd), 100)
  assert.equal(unit(gbp), 100)
  assert.equal(money(0, idr), 'Rp0')
  assert.equal(money(12000, idr), 'Rp12.000')
  assert.equal(money(12000, idr, 'en'), 'Rp12,000')
  assert.equal(money(250, gbp), '£2.50')
  assert.equal(money(299, usd, 'en'), '$2.99')
  assert.equal(compareMeals('uk_eu', 284).buy, null)
  assert.equal(compareMeals('uk_eu', 285).buy.cost, 285)
  assert.equal(compareMeals('us_na', 299).buy.cost, 298)
})

test('chat mengenali rupiah termasuk nol, pecahan ribu dan nominal rendah', () => {
  for (const [text, amount] of [
    ['Rp5.000', 5000],
    ['Rp 2.000', 2000],
    ['Rp. 5.000,00', 5000],
    ['budget 10,000?', 10000],
    ['Rp1234567', 1234567],
    ['0rb', 0],
    ['Rp0', 0],
    ['2rb', 2000],
    ['5,5 ribu', 5500],
    ['1.25k', 1250],
    ['Rp 7 ribu', 7000],
    ['masak apa dengan 5K?', 5000],
    ['ada 1 telur, uangku 5.000', 5000],
    ['Saya punya Rp5.000. Punya 1 telur.', 5000],
    ['5000', 5000],
    ['0', 0],
    ['sisa 5000', 5000],
    ['IDR 7,500', 7500],
    ['budget 0', 0]
  ])
    assert.equal(parseBudget(text, idr), amount, text)
})

test('chat membaca dolar / pound tanpa pembulatan', () => {
  for (const [text, region, amount] of [
    ['£2.50', gbp, 250],
    ['2 pounds', gbp, 200],
    ['GBP 1.90', gbp, 190],
    ['$2.99', usd, 299],
    ['$0.05', usd, 5],
    ['3.5 dollars', usd, 350],
    ['budget 2.5', usd, 250],
    ['2.50', usd, 250],
    ['I have 2 eggs and $2.', usd, 200],
    ['USD 5', usd, 500],
    ['$2,75', usd, 275]
  ])
    assert.equal(parseBudget(text, region), amount, text)
})

test('chat menolak jumlah bahan, nominal negatif, ambigu atau beda mata uang', () => {
  for (const text of [
    'mi telur',
    '2 telur',
    '5000 gram',
    '2kg',
    'Rp-5000',
    'Rp -5.000',
    '-5rb',
    '-Rp 5.000',
    '5rb atau 10rb',
    'Rp5.000–7.000',
    'USD 5000',
    '$5000',
    'Rp5.50',
    'Rp2.5',
    '0.0001k',
    '123456789123456789',
    '5.000rb',
    null,
    {},
    ''
  ]) {
    assert.equal(parseBudget(text, idr), null, String(text))
  }
  for (const text of ['2 eggs', 'Rp5.000', '£2', '3 pounds', '5rb', '$1.005', '2-3 dollars', '$-3']) {
    assert.equal(parseBudget(text, usd), null, text)
  }
})

// Totals independently reconciled with the itemized prices for each market.
const expectedPrices = {
  jogja_solo: [
    [7000, 11500, 14000, 16000, 25000],
    [6000, 8000, 12500, 19500]
  ],
  jabodetabek: [
    [9000, 14000, 18000, 22000],
    [7000, 10000, 15000]
  ],
  bandung: [
    [9000, 12000, 16000, 26000],
    [8500, 10500, 17500]
  ],
  surabaya_malang: [
    [10000, 14000, 19000, 26000],
    [6500, 11500, 18000]
  ],
  medan: [
    [9000, 13000, 22000],
    [8000, 15000]
  ],
  makassar_bali: [
    [6000, 10000, 15000, 18000, 20000],
    [8000, 14000]
  ],
  us_na: [
    [298, 349, 449, 600, 1085],
    [200, 494, 1048]
  ],
  uk_eu: [
    [285, 360],
    [175, 370]
  ],
  asia_global: [
    [390, 550],
    [155, 410]
  ]
}

test('sembilan wilayah dan posisi penggeser dari nol sampai batas maksimum tercakup', () => {
  assert.deepEqual(regions.map((r) => r.id).sort(), Object.keys(expectedPrices).sort())
  const positions = regions.map((r) => r.maxBudget / r.stepBudget + 1)
  assert.equal(
    positions.reduce((a, b) => a + b),
    374
  )
})

for (const [id, [buyPrices, cookPrices]] of Object.entries(expectedPrices)) {
  const r = getRegion(id)
  test(id + ' • harga, bahasa, bahan, dan langkah konsisten', () => {
    const meals = [...buyOptions(id), ...cookOptions(id)]
    const en = [...buyOptions(id, 'en'), ...cookOptions(id, [], 'en')]
    assert.equal(new Set(meals.map((m) => m.id)).size, meals.length)
    assert.deepEqual(
      meals.map((m) => m.cost),
      [...buyPrices, ...cookPrices]
    )
    assert.equal(r.benchmarks.streetMealMin, buyPrices[0])
    for (const [index, meal] of meals.entries()) {
      const translated = en[index]
      assert.equal(meal.id, translated.id)
      assert.equal(meal.cost, translated.cost)
      assert.ok(meal.title && translated.title)
      assert.equal(meal.items.length, new Set(meal.items.map((i) => i.id)).size)
      assert.deepEqual(
        meal.items.map((i) => i.id),
        translated.items.map((i) => i.id)
      )
      assert.ok(meal.items.every((i) => i.id && i.name && Number.isSafeInteger(i.price) && i.price > 0))
      assert.ok(translated.items.every((i) => i.name))
      assert.equal(
        meal.cost,
        meal.items.reduce((cost, item) => cost + item.price, 0)
      )
      if (index < buyPrices.length) {
        assert.ok(meal.place && translated.place)
      } else {
        assert.ok(meal.steps.length >= 2)
        assert.ok(meal.steps.some((step) => Number.isInteger(step.seconds) && step.seconds > 0))
        assert.ok(
          meal.steps.every(
            (step, i) =>
              step.text && translated.steps[i].text && step.seconds === translated.steps[i].seconds
          )
        )
        assert.equal(
          cookOptions(
            id,
            meal.items.map((i) => i.id)
          ).find((m) => m.id === meal.id).cost,
          0
        )
      }
    }
  })

  test(id + ' • setiap posisi dan batas harga ± satu satuan terkecil, ID & EN', () => {
    const values = new Set([0, r.defaultBudget, Number.MAX_SAFE_INTEGER])
    assert.ok(r.stepBudget > 0)
    for (let b = 0; b <= r.maxBudget; b += r.stepBudget) values.add(b)
    for (const n of [...buyPrices, ...cookPrices]) {
      for (const b of [n - 1, n, n + 1]) values.add(b)
    }
    for (const b of values) {
      const local = compareMeals(id, b)
      const english = compareMeals(id, b, [], 'en')
      for (const [key, prices] of [
        ['buy', buyPrices],
        ['cook', cookPrices]
      ]) {
        const expected = prices.filter((cost) => cost <= b).at(-1) ?? null
        assert.equal(local[key]?.cost ?? null, expected, key + ' @ ' + b)
        assert.equal(local[key]?.id, english[key]?.id)
        assert.equal(english[key]?.cost ?? null, expected)
      }
      assert.equal(local.minBuy, buyPrices[0])
      assert.equal(local.minCook, cookPrices[0])
    }
  })
}

test('chat membedakan stok berangka dari anggaran dan menolak rentang tak pasti', () => {
  for (const text of ['punya 1 mi dan 5rb', 'sisa 2 tahu, Rp5.000', 'punya 1 Indomie, 5000 rupiah']) {
    assert.equal(parseBudget(text, idr), 5000, text)
  }
  for (const text of [
    'punya 1 panci',
    'beli apa kalau punya 1 wortel?',
    'sisa 2 bungkus mi',
    '5 s/d 10rb',
    '5 sampai 10 ribu',
    '5rb sampai 10',
    'Rp 2..500',
    'Rp 5,,000',
    '5000 USD'
  ]) {
    assert.equal(parseBudget(text, idr), null, text)
  }
  for (const text of ['2 to 5 dollars', '2.99–4.50 USD', 'budget $2..50', '£2.00']) {
    assert.equal(parseBudget(text, usd), null, text)
  }
})

test('nominal berformat yang ditampilkan bisa dibaca kembali tanpa kehilangan sen', () => {
  for (const region of [idr, usd, gbp]) {
    for (const lang of ['id', 'en']) {
      for (const n of [0, 1, 2000, 123456, 1234567, 345678901]) {
        assert.equal(parseBudget(money(n, region, lang), region), n)
      }
    }
  }
})

test('chat dan formulir memakai batas angka yang sama dan menolak mata uang tidak dikenal', () => {
  assert.equal(parseBudget('Rp10000000000', idr), null)
  assert.equal(parseBudget('$10000000.00', usd), null)
  assert.equal(parseBudget('Rp5000', { currency: 'constructor' }), null)
})

test('prioritaskan bahan di kos dan masakan tanpa belanja jika stok mencukupi', () => {
  const selected = compareMeals(jogja, 12000, ['chili']).cook
  assert.equal(selected.cost, 5500)
  const free = compareMeals(jogja, 12000, ['noodle-1', 'egg-1', 'chili']).cook
  assert.equal(free.cost, 0)
  for (const region of regions) {
    for (const option of cookOptions(region.id)) {
      const owned = option.items.map((item) => item.id)
      const planned = compareMeals(region.id, region.maxBudget, owned)
      assert.equal(planned.cook.cost, 0)
      assert.equal(planned.minCook, 0)
    }
  }
})
test('stok dua telur juga cukup untuk hidangan dengan satu telur', () => {
  assert.equal(compareMeals(jogja, 5000, ['egg-2']).cook?.cost, 4000)
  assert.equal(compareMeals(jogja, 5000, ['egg-1', 'egg-2']).cook?.cost, 4000)
})
