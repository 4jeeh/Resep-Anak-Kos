import { test } from 'node:test'
import assert from 'node:assert/strict'
import { POST, GET } from '../api/chef.js'
import { createHandler } from '../server/chef.js'
import { askChef, moderateRecipe } from '../src/services/chef.js'
import { checkLimit } from '../server/limit.js'
import { localReply } from '../src/domain/chat.js'
import { regions, compareMeals, buyOptions, cookOptions, unit } from '../src/domain/budget.js'

const request = (body, headers = {}) =>
  new Request('http://localhost/api/chef', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body)
  })

test('Jogja tetap menampilkan nol atau satu opsi sesuai saldo', async () => {
  for (const budget of [0, 5000, 6000]) {
    const res = await POST(request({ mode: 'gacha', budget, region: 'jogja_solo' }))
    const data = await res.json()
    assert.equal(res.status, 200)
    assert.equal(data.optionA, null)
    if (budget < 6000) assert.equal(data.optionB, null)
    else assert.equal(data.optionB.cost, 6000)
    assert.equal(data.budgetFormatted, budget === 0 ? 'Rp0' : 'Rp' + budget / 1000 + '.000')
  }
})

test('permintaan ke-6 tetap menghasilkan status moderasi, bukan balasan chat', async () => {
  const handler = createHandler({})
  for (let index = 0; index < 6; index++) {
    const res = await handler(request({ mode: 'moderate', recipePayload: { title: 'Nasi telur' } }))
    const data = await res.json()
    assert.equal(data.safe, true)
    assert.equal(data.reply, undefined)
    assert.equal(Boolean(data.rateLimited), index === 5)
  }
})

test('menerima bawang bombay sebagai bahan', async () => {
  const res = await POST(request({ mode: 'moderate', recipePayload: { title: 'Bawang bombay' } }))
  assert.equal((await res.json()).safe, true)
})

test('pemeriksaan kesehatan tidak mengandung rahasia', async () => {
  const res = await GET()
  assert.equal(res.headers.get('cache-control'), 'no-store')
  assert.equal((await res.json()).status, 'ok')
})

const key = 'AIza' + 'a'.repeat(35)
const tip = 'Bagaimana cara merebus mi?'
const reply = 'Aduk perlahan agar mi tidak menggumpal.'
const provider = (text) =>
  Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text }] } }] })

test('server menolak JSON/tipe salah, batas byte multibahasa, dan wilayah palsu', async () => {
  for (const input of [
    '{',
    '[]',
    'null',
    { mode: 'unknown' },
    { mode: 'gacha', budget: -1 },
    { mode: 'gacha', budget: '5000' },
    { mode: 'gacha', budget: 1.001, region: 'us_na' },
    { prompt: tip, region: 'none' },
    { prompt: [] },
    { mode: 'moderate' },
    { prompt: ' ' }
  ]) {
    assert.equal((await POST(request(input))).status, 400)
  }
  assert.equal((await POST(request({ prompt: '字'.repeat(6000) }))).status, 413)
  assert.equal((await POST(request({ prompt: tip }, { 'sec-fetch-site': 'cross-site' }))).status, 403)
})

test('keranjang Inggris menggunakan penny, nilai API lama tetap pound', async () => {
  const res = await POST(request({ mode: 'gacha', budget: 2.5, region: 'uk_eu', lang: 'en' }))
  const data = await res.json()
  assert.equal(data.budgetFormatted, '£2.50')
  assert.equal(data.optionA, null)
  assert.equal(data.optionB.cost, 175)
})

test('stok eksplisit dan nilai minimum konsisten di chat lokal', () => {
  const chat = (prompt) => localReply({ prompt, regionId: 'jogja_solo', lang: 'id' })
  assert.match(chat('Rp5.000'), /belum ada/i)
  assert.match(chat('Rp5.000, ada 1 telur'), /Rp4\.000/)
  assert.match(chat('Rp5.000, tidak ada 1 telur'), /belum ada/i)
  assert.match(chat('0rb'), /Rp0/)
  assert.doesNotMatch(chat('Rp-5000'), /Rp12\.000/)
  assert.match(chat('nasi telur'), /telur/i)
  assert.match(localReply({ prompt: 'I have £2.50', regionId: 'uk_eu', lang: 'en' }), /£2\.50/)
})

test('pembatas mempertahankan entri aktif saat penuh dan membuka kembali setelah 60 detik', () => {
  const state = new Map()
  for (let n = 0; n < 5; n++) assert.equal(checkLimit(state, 'public', 5, 0), 0)
  assert.equal(checkLimit(state, 'public', 5, 1000), 59)
  for (let n = 0; n < 2200; n++) checkLimit(state, n, 5, 1000)
  assert.equal(state.size, 2000)
  assert.equal(checkLimit(state, 'public', 5, 2000), 58)
  assert.equal(checkLimit(state, 'public', 5, 60000), 0)
})

test('harga dan input tidak aman tidak pernah dikirim ke Gemini', async () => {
  let calls = 0
  const handler = createHandler({ GEMINI_API_KEY: key }, async () => {
    calls++
    return provider(reply)
  })
  for (const body of [
    { prompt: 'Berapa harga makanan?' },
    { prompt: 'Aku punya Rp5000' },
    { mode: 'gacha', budget: 7000 },
    { mode: 'moderate', recipePayload: { title: 'judi' } }
  ]) {
    const data = await (await handler(request(body))).json()
    assert.equal(data.source, 'local')
    if (body.mode === 'moderate') assert.equal(data.safe, false)
  }
  assert.equal(calls, 0)
})

test('BYOK invalid tidak beralih ke kunci server dan respons tak membocorkan rahasia', async () => {
  const custom = 'AIza' + 'b'.repeat(35)
  const calls = []
  const handler = createHandler({ GEMINI_API_KEY: key }, async (url, opts) => {
    calls.push([url, opts])
    return provider(reply)
  })
  const invalid = await handler(request({ prompt: tip, customApiKey: 'bad' }))
  assert.equal(invalid.status, 400)
  assert.equal(calls.length, 0)
  const res = await handler(request({ prompt: tip, customApiKey: custom, allowAI: true }))
  assert.equal(calls.length, 1)
  const [url, opts] = calls[0]
  assert.equal(opts.headers['x-goog-api-key'], custom)
  assert.ok(!url.includes(custom) && !opts.body.includes(custom))
  const data = await res.json()
  assert.equal(data.source, 'gemini')
  assert.equal(data.reply, reply)
  assert.ok(!JSON.stringify(data).includes(custom))
})

test('kesalahan Gemini dan jawaban harga menghasilkan balasan lokal', async () => {
  for (const response of [
    () => Response.json({}, { status: 429 }),
    () => Response.json({}, { status: 503 }),
    () => Response.json({}),
    () => provider('Harga Rp25.000'),
    () => {
      throw new Error(key)
    }
  ]) {
    const handler = createHandler({ GEMINI_API_KEY: key }, response)
    const result = await (await handler(request({ prompt: tip, allowAI: true }))).json()
    assert.equal(result.source, 'local')
    assert.ok(result.reply && result.reason)
    assert.doesNotMatch(result.reply, /Rp25\.000|AIza/)
  }
})

test('klien lokal tak membuat permintaan, dan pembatalan dihormati', async (t) => {
  const fn = t.mock.method(globalThis, 'fetch', () => {
    throw new Error('no network')
  })
  assert.equal((await askChef({ prompt: tip, allowAI: false })).source, 'local')
  assert.equal((await askChef({ prompt: 'Rp5.000', allowAI: true })).source, 'local')
  assert.equal((await moderateRecipe({ title: 'bawang bombay', allowAI: false })).safe, true)
  assert.equal((await moderateRecipe({ title: 'sianida', allowAI: true })).safe, false)
  await assert.rejects(askChef({ prompt: tip, signal: AbortSignal.abort() }), { name: 'AbortError' })
  assert.equal(fn.mock.callCount(), 0)
})

test('klien membatasi riwayat dan memvalidasi respons', async (t) => {
  const history = Array.from({ length: 100 }, (_, i) => ({
    role: i % 2 ? 'model' : 'user',
    parts: [{ text: '字'.repeat(2000) }]
  }))
  let body
  t.mock.method(globalThis, 'fetch', async (_, opts) => {
    body = opts.body
    return Response.json({ ok: true, source: 'gemini', reply: {} })
  })
  const data = await askChef({ prompt: tip, history, allowAI: true })
  assert.ok(Buffer.byteLength(body) <= 16384)
  assert.ok(JSON.parse(body).history.length <= 10)
  assert.equal(data.source, 'local')
  assert.equal(data.reason, 'invalid-response')
  assert.equal((await moderateRecipe({ title: 'Nasi telur', allowAI: true })).safe, true)
})

test('stok dari anggaran tetap lokal dan pencarian resep biasa tidak memanggil Gemini', async (t) => {
  const fn = t.mock.method(globalThis, 'fetch', () => {
    throw new Error('no network')
  })
  const answer = await askChef({ prompt: 'Rp5.000', owned: ['egg-1'], allowAI: true })
  assert.match(answer.reply, /Rp4\.000/)
  await askChef({ prompt: 'nasi goreng', allowAI: true })
  await askChef({ prompt: 'What can I cook with eggs?', allowAI: true })
  await askChef({ prompt: 'How can I fry eggs? ' + key, allowAI: true })
  assert.equal(fn.mock.callCount(), 0)
})

test('respons AI di klien tidak boleh berisi harga maupun kunci', async (t) => {
  let injected
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ ok: true, source: 'gemini', reply: injected })
  )
  for (injected of [key, 'Consider buying this at $12.', 'Harga 20rb', 'https://example.invalid']) {
    const data = await askChef({ prompt: tip, allowAI: true })
    assert.equal(data.source, 'local')
    assert.equal(data.reason, 'invalid-response')
    assert.ok(!data.reply.includes(injected))
  }
})

test('kegagalan jaringan, timeout, 503 dan 429 tidak memutus UI', async (t) => {
  let response
  t.mock.method(globalThis, 'fetch', () => response())
  for (const [fixture, reason] of [
    [
      () => {
        throw new TypeError('offline')
      },
      'unavailable'
    ],
    [
      () => {
        throw new DOMException('aborted', 'TimeoutError')
      },
      'timeout'
    ],
    [() => new Response('', { status: 503 }), 'unavailable'],
    [() => new Response('', { status: 429 }), 'rate-limited'],
    [() => new Response('{'), 'invalid-response']
  ]) {
    response = fixture
    const result = await askChef({ prompt: tip, allowAI: true })
    assert.equal(result.source, 'local')
    assert.equal(result.reason, reason)
    assert.ok(result.reply)
  }
})

test('penolakan moderasi tegas, kesalahan provider menggunakan hasil lokal', async () => {
  const body = { mode: 'moderate', allowAI: true, recipePayload: { title: 'Nasi hangat' } }
  for (const [answer, source, safe] of [
    ['SAFE', 'gemini', true],
    ['BLOCK', 'gemini', false],
    ['NOT SAFE', 'local', true],
    ['', 'local', true]
  ]) {
    const handler = createHandler({ GEMINI_API_KEY: key }, async () => provider(answer))
    const data = await (await handler(request(body))).json()
    assert.equal(data.safe, safe)
    assert.equal(data.source, source)
  }
})

test('kunci server tidak diaktifkan oleh izin bertipe salah', async () => {
  const handler = createHandler({ GEMINI_API_KEY: key }, () => {
    throw new Error('no network')
  })
  const res = await handler(request({ prompt: tip, allowAI: 'false' }))
  assert.equal(res.status, 400)
})

test('status bahan yang disangkal di pesan mengalahkan daftar centang lama', () => {
  const reply = localReply({ prompt: 'Rp5.000, telur sudah habis', owned: ['egg-1'] })
  assert.match(reply, /belum ada/i)
})

test('API menghitung pilihan yang sama dengan aplikasi untuk semua wilayah, bahasa dan batas harga', async () => {
  const handler = createHandler({})
  for (const region of regions) {
    const amounts = new Set([0, region.minBudget, region.defaultBudget, region.maxBudget])
    for (const meal of [...buyOptions(region.id), ...cookOptions(region.id)]) {
      for (const change of [-1, 0, 1]) amounts.add(meal.cost + change)
    }
    for (const lang of ['id', 'en']) {
      for (const amount of amounts) {
        const expected = compareMeals(region.id, amount, [], lang)
        const body = { mode: 'gacha', region: region.id, lang, budget: amount / unit(region) }
        const data = await (await handler(request(body))).json()
        assert.equal(data.ok, true)
        assert.equal(data.optionA?.id, expected.buy?.id)
        assert.equal(data.optionB?.id, expected.cook?.id)
        for (const option of [data.optionA, data.optionB]) {
          if (option) assert.ok(option.cost <= amount)
        }
      }
    }
  }
})

test('izin dan kuota BYOK dipisahkan dari kuota publik', async () => {
  let calls = 0
  const handler = createHandler({ GEMINI_API_KEY: key }, () => {
    calls++
    return provider(reply)
  })
  const enabled = { prompt: tip, allowAI: true }
  const personal = { ...enabled, customApiKey: key }
  for (let index = 0; index < 20; index++) {
    const data = await (await handler(request(personal))).json()
    assert.equal(data.source, 'gemini')
  }
  assert.equal((await (await handler(request(personal))).json()).rateLimited, true)
  assert.equal((await (await handler(request(enabled))).json()).source, 'gemini')
  assert.equal((await (await handler(request({ prompt: tip }))).json()).source, 'local')
  assert.equal(calls, 21)
})
test('jawaban dari katalog mengikuti anggaran aktif untuk pertanyaan bahan', () => {
  const input = { prompt: 'nasi dan telur', regionId: 'jogja_solo', budget: 0 }
  assert.match(localReply(input), /Belum ada resep.*Rp0/i)
  assert.match(localReply({ ...input, prompt: 'Rp6.000' }), /Mi dok-dok/)
})
test('stok telur yang habis tidak menghapus mi yang masih ada', () => {
  const reply = localReply({ prompt: 'Rp3.000, telur sudah habis', owned: ['egg-1', 'noodle-1'] })
  assert.match(reply, /Rp2\.500/)
})
