import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import axe from 'axe-core'

const sizes = [
  [320, 640],
  [375, 812],
  [390, 844],
  [768, 1024],
  [900, 768],
  [1024, 768],
  [1440, 900]
]
const issues = []
async function layout(page, view) {
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    const failed = await page.evaluate(async () => {
      await document.fonts.ready
      const errors = []
      const rect = (selector) => document.querySelector(selector)?.getBoundingClientRect()
      const nav = rect('nav')
      const content = rect('.page')
      const setTimer = rect('dialog .inline-row button')
      if (setTimer && setTimer.width < 44) errors.push('timer submit too narrow')
      const digits = rect('dialog .digits')
      if (digits && digits.right + 16 > rect('dialog .clock button').left) errors.push('timer overlap')
      if (innerWidth < 900 && content.bottom > nav.top + 1) errors.push('content covers navigation')
      if (innerWidth >= 900 && (rect('.brand').right > nav.left || nav.right > rect('.tools').left))
        errors.push('header overlap')
      for (const el of document.querySelectorAll(
        'html,.page,button,summary,input,dialog,.entry,.check,h1,h2,select,.message'
      )) {
        const bounds = el.getBoundingClientRect()
        if (!bounds.width) continue
        if (
          bounds.right > innerWidth + 1 ||
          bounds.left < -1 ||
          (el.scrollWidth > el.clientWidth + 2 && !el.matches('input,select'))
        )
          errors.push(el.className || el.tagName)
      }
      return errors
    })
    assert.deepEqual(failed, [], view + ' at ' + width + 'px: ' + failed.join(', '))
  }
  await page.setViewportSize({ width: 390, height: 844 })
}
async function a11y(page, label) {
  await page.addScriptTag({ content: axe.source })
  const results = await page.evaluate(async () => {
    const report = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }
    })
    return report.violations.map((v) => [v.id, v.nodes.slice(0, 4).map((n) => n.target.join(' '))])
  })
  if (results.length) issues.push({ label, results })
}
async function run(browser, baseURL) {
  const page = await browser.newPage({
    baseURL,
    locale: 'id-ID',
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce'
  })
  page.setDefaultTimeout(8000)
  page.on('pageerror', (error) => issues.push(error.message))
  page.on('console', (msg) => {
    if (['warning', 'error'].includes(msg.type())) issues.push(msg.text())
  })
  const calls = []
  await page.route('**/api/chef', async (route) => {
    calls.push(route.request().postDataJSON())
    await route.fulfill({ json: { ok: true, source: 'local', reason: 'unavailable' } })
  })
  const btn = (name) => page.getByRole('button', { name, exact: true })
  const click = (name) => btn(name).click()
  const find = (s) => page.locator(s)
  const text = (s) => find(s).innerText()
  const dialog = find('dialog')
  const key = (k) => page.keyboard.press(k)
  await page.goto('/')
  await find('.amount').waitFor()
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  assert.equal(await find('details').count(), 2)
  await layout(page, 'home')
  await a11y(page, 'home')
  await find('.amount').focus()
  await key('Enter')
  await dialog.waitFor()
  await a11y(page, 'budget editor')
  await key('Escape')
  await dialog.waitFor({ state: 'detached' })
  assert.ok(
    await find('.amount').evaluate((el) => el === document.activeElement),
    'return focus to opener'
  )

  await find('summary').first().click()
  await find('details[open] .breakdown').waitFor()
  await layout(page, 'buy details')
  await click('Lihat cara masak')
  await layout(page, 'ingredient list')
  await a11y(page, 'ingredient list')
  await click('Lihat cara masak')
  await click('Langkah berikutnya')
  await layout(page, 'cooking')
  await a11y(page, 'steps')
  await click('Mulai timer · 2:00')
  await click('Jeda')
  await find('nav [aria-label^="Timer "]').click()
  await dialog.getByRole('button', { name: 'Mulai', exact: true }).click()
  await dialog.getByRole('button', { name: 'Jeda' }).click()
  await click('Atur ulang')
  await click('5 menit')
  assert.equal(await text('dialog .digits'), '05:00')
  await layout(page, 'timer')
  await find('[name="minutes"]').fill('180')
  await click('Atur')
  assert.equal(await text('dialog .digits'), '180:00')
  await layout(page, 'custom timer')
  await a11y(page, 'timer')
  await key('Escape')
  await click('Anggaran')
  const amount = async (value) => {
    await find('.amount').click()
    if (value === 5000) await click(/^Rp5[.,]000$/)
    else await dialog.getByRole('textbox').fill(String(value))
    await dialog.locator('.action').click()
  }
  await find('.amount').click()
  await dialog.getByRole('textbox').fill('-1')
  assert.ok(await dialog.locator('.action').isDisabled())
  await key('Escape')
  for (const [value, count] of [
    [0, 0],
    [6000, 1],
    [7000, 2],
    [5000, 0]
  ]) {
    await amount(value)
    assert.equal(await find('.offer').count(), count, 'budget ' + value)
  }
  assert.match(await text('.results'), /Kurang Rp2\.000/)
  assert.match(await text('.results'), /Kurang Rp1\.000/)
  await layout(page, 'budget too small')
  await click('Cek bahan di kos')
  await a11y(page, 'pantry')
  await page.getByLabel('1 butir telur', { exact: true }).check()
  await click('Hitung biaya')
  assert.equal(await text('.offer strong'), 'Rp4.000')
  await layout(page, 'after applying stock')
  await click('Tanya')
  const send = async (prompt) => {
    const index = await find('.model').count()
    await page.getByLabel('Pesan', { exact: true }).fill(prompt)
    await click('Kirim')
    const answer = find('.model').nth(index)
    await answer.waitFor()
    return answer.innerText()
  }
  assert.match(await send('Rp5.000'), /Rp4\.000/)
  await send('Bagaimana cara merebus telur?')
  assert.equal(calls.length, 0)
  await find('.tools .icon').click()
  await dialog.getByRole('checkbox').first().check()
  await find('[type=password]').fill('invalid')
  assert.ok(await dialog.locator('.action').isDisabled())
  await find('[type=password]').fill('')
  await click('Simpan pengaturan')
  assert.match(await send('Rp5.000, telur sudah habis'), /Belum ada menu/)
  assert.match(await send('Bagaimana cara merebus telur?'), /Gemini tidak tersedia/)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].allowAI, true)
  await layout(page, 'chat')
  await a11y(page, 'chat')
  await click('Bersihkan')
  await click('Hapus semua')
  assert.equal(await find('.message').count(), 0)

  await click('Resep')
  await find('.entry').first().waitFor()
  await layout(page, 'recipes')
  await a11y(page, 'recipes')
  await find('.filters select').selectOption('area')
  await find('.filters input').check()
  await find('.search input').fill('tidakditemukan')
  await click('Hapus filter')
  await find('.search input').fill('mi telur')
  await find('.entry-open').first().press('Enter')
  await find('.checklist').waitFor()
  await click('Kembali')
  await click('Tulis resep')
  await layout(page, 'add recipe')
  await a11y(page, 'add recipe')
  const fields = {
    title: 'Roti dapur',
    cost: '5000',
    time: '7',
    ingredients: 'Roti\nSelai',
    steps: 'Panggang roti.\nOles selai.'
  }
  for (const [field, value] of Object.entries(fields)) await find('[name="' + field + '"]').fill(value)
  await click('Simpan resep')
  assert.match(await text('.catalog'), /Roti dapur/)
  await page.reload()
  await click('Resep')
  await find('.search input').fill('selai roti')
  await click('Hapus Roti dapur')
  await click('Hapus')
  assert.equal(await btn('Hapus Roti dapur').count(), 0)
  await find('.tools .icon').click()
  await dialog.locator('select').selectOption('en')
  await click('Save settings')
  await click('Budget')
  await find('.area').click()
  assert.equal(await find('.options button').count(), 9)
  await find('.options button').nth(6).click()
  await layout(page, 'English and US region')
  await amount('4.25')
  assert.match(await text('.amount'), /\$4\.25/)
  await find('.area').click()
  await find('.options button').nth(7).click()
  assert.match(await text('.amount'), /£/)
  await page.context().setOffline(true)
  await page.getByText(/Offline ·/).waitFor()
  await find('.area').click()
  await find('.options button').first().click()
  await amount(5000)
  assert.equal(await find('.offer').count(), 0)
  assert.match(await text('.results'), /Rp6,000/)
  await find('.area').click()
  await find('.options button').nth(7).click()
  await page.reload()
  await page.getByText(/Offline ·/).waitFor()
  assert.match(await text('.amount'), /£/)
  await click('Recipes')
  await find('.entry').first().waitFor()
  await click('Ask')
  await page.getByLabel('Message', { exact: true }).fill('Rice and egg')
  await click('Send')
  await find('.model').waitFor()
  assert.match(await text('.model'), /Local catalog/)
  assert.equal(calls.length, 1)
  const cached = await page.evaluate(async () => {
    const keys = await caches.keys()
    return (
      await Promise.all(
        keys.map(async (k) => (await (await caches.open(k)).keys()).map((r) => new URL(r.url).pathname))
      )
    ).flat()
  })
  assert.ok(cached.includes('/index.html') && !cached.some((p) => p.startsWith('/api')))
  await page.context().setOffline(false)
  await page.evaluate(() => {
    document.cookie = 'user_region=%xx; path=/'
    localStorage.setItem('dukun_chat', '[null]')
    localStorage.setItem('custom_recipes', '{broken')
  })
  await page.reload()
  await click('Recipes')
  await find('.entry').first().waitFor()
  await click('Ask')
  await find('.messages h2').waitFor()
  await page.close()
  assert.deepEqual(issues, [])
}

const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false }, logLevel: 'error' })
try {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
  try {
    const url = 'http://127.0.0.1:' + server.httpServer.address().port
    await run(browser, url)
    process.stdout.write(
      'Chrome smoke passed, axe and console clear, widths ' + sizes.map(([w]) => w).join(', ') + '\n'
    )
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
