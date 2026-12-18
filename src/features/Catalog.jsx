import { useMemo, useState } from 'react'
import { ChevronRight, Plus, Search, Trash2 } from 'lucide-react'
import { recipes, recipePrice, searchRecipes } from '../domain/recipes.js'
import { getRegion, unit } from '../domain/budget.js'
import { amountInput } from '../domain/inputs.js'
import { isRecipe, readList, saveRecipes } from '../storage/local.js'
import { allowedText } from '../domain/chat.js'
import { Action, Dialog, Heading } from '../ui/Controls.jsx'

function RecipeForm({ en, region, close, add }) {
  const [error, setError] = useState('')
  function submit(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const text = (k) => values.get(k).trim()
    const lines = (k) =>
      text(k)
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
    const title = text('title')
    const ingredients = lines('ingredients')
    const steps = lines('steps')
    const amount = amountInput(text('cost'), unit(region))
    if (!title || !ingredients.length || !steps.length || amount === null) {
      setError(
        en
          ? 'Check the name, cost, ingredients and steps.'
          : 'Periksa nama, biaya, bahan, dan langkah memasak.'
      )
      return
    }
    if (!allowedText([title, ...steps, ...ingredients].join(' '))) {
      setError(
        en
          ? 'Check that all lines describe food and cooking.'
          : 'Periksa kembali isi resep dan bahan yang digunakan.'
      )
      return
    }
    const costField = { IDR: 'costIdr', USD: 'costUsd', GBP: 'costGbp' }[region.currency]
    const ok = add({
      id: 'custom-' + crypto.randomUUID(),
      region: region.id,
      regionLabel: region.shortName,
      title,
      titleEn: title,
      ingredients,
      ingredientsEn: ingredients,
      steps,
      stepsEn: steps,
      cookTimeMinutes: Number(text('time')),
      [costField]: amount / unit(region)
    })
    if (!ok)
      setError(
        en
          ? 'Storage unavailable. Your draft is still here.'
          : 'Belum bisa menyimpan. Isianmu masih ada di sini.'
      )
  }
  return (
    <Dialog title={en ? 'New recipe' : 'Tulis resep'} en={en} onClose={close}>
      <form onSubmit={submit} className="stack">
        <label className="field">
          {en ? 'Recipe name' : 'Nama resep'}
          <input required maxLength={80} name="title" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="field">
            {en ? 'Cost' : 'Biaya'} ({region.currency})
            <input required inputMode="decimal" maxLength={14} name="cost" />
          </label>
          <label className="field">
            {en ? 'Minutes' : 'Menit'}
            <input type="number" min={1} max={180} required name="time" />
          </label>
        </div>
        <label className="field">
          {en ? 'Ingredients, one per line' : 'Bahan, satu per baris'}
          <textarea rows={3} required maxLength={900} name="ingredients" />
        </label>
        <label className="field">
          {en ? 'Steps, one per line' : 'Langkah, satu per baris'}
          <textarea rows={4} required maxLength={2400} name="steps" />
        </label>
        {error && <p role="alert">{error}</p>}
        <p>{en ? 'Saved in this browser only.' : 'Tersimpan di browser ini saja.'}</p>
        <Action type="submit">{en ? 'Save recipe' : 'Simpan resep'}</Action>
      </form>
    </Dialog>
  )
}

export default function Catalog({ en, region, budget, format, showRecipe }) {
  const [custom, setCustom] = useState(() => readList('custom_recipes', isRecipe))
  const [query, search] = useState('')
  const [mode, filter] = useState('all')
  const [limit, restrict] = useState(false)
  const [count, show] = useState(18)
  const [modal, open] = useState(null)
  const [feedback, notify] = useState('')
  const [error, fail] = useState(false)
  const visible = useMemo(() => {
    const all = mode === 'own' ? custom : [...custom, ...recipes]
    return searchRecipes(all, query).filter((recipe) => {
      const cost = recipePrice(recipe, region)
      return (
        (mode !== 'area' || recipe.region === region.id) && (!limit || (cost != null && cost <= budget))
      )
    })
  }, [custom, query, mode, region, budget, limit])
  function clear() {
    search('')
    filter('all')
    restrict(false)
    show(18)
  }
  function persist(next) {
    try {
      saveRecipes(next)
    } catch {
      return false
    }
    setCustom(next)
    open(null)
    return true
  }
  function add(recipe) {
    if (!persist([recipe, ...custom])) return false
    clear()
    filter('own')
    notify(en ? 'Recipe saved.' : 'Resep tersimpan.')
    return true
  }
  const name = (r) => (en && r.titleEn ? r.titleEn : r.title)
  const costText = (r) =>
    recipePrice(r, region) === null
      ? en
        ? 'No local price'
        : 'Belum ada harga lokal'
      : format(recipePrice(r, region))
  function select(r) {
    const items = (en ? (r.ingredientsEn ?? r.ingredients) : r.ingredients) ?? []
    const minutes = r.cookTimeMinutes || 0
    showRecipe({
      title: name(r),
      description: en ? r.descEn || r.desc : r.desc,
      minutes,
      meta: [
        costText(r),
        minutes ? minutes + (en ? ' min' : ' menit') : '',
        en ? r.equipmentEn || r.equipment : r.equipment
      ]
        .filter(Boolean)
        .join(' · '),
      items: items.map((name, id) => ({ name, id })),
      steps: (en && r.stepsEn?.length ? r.stepsEn : r.steps).map((text) => ({ text }))
    })
  }
  return (
    <section className="library">
      <div className="row">
        <Heading>{en ? 'Recipe book' : 'Buku resep'}</Heading>
        <button className="link" onClick={() => open('write')}>
          <Plus size={20} />
          {en ? 'New recipe' : 'Tulis resep'}
        </button>
      </div>
      <label className="search">
        <Search size={20} />
        <input
          value={query}
          type="search"
          aria-label={en ? 'Search recipes' : 'Cari resep'}
          placeholder={en ? 'Recipe or ingredients' : 'Cari resep atau bahan'}
          onChange={(e) => {
            search(e.target.value)
            show(18)
            notify('')
          }}
        />
      </label>
      <div className="filters">
        <select
          aria-label={en ? 'Recipe collection' : 'Koleksi resep'}
          value={mode}
          onChange={(e) => {
            filter(e.target.value)
            show(18)
          }}
        >
          <option value="all">{en ? 'All recipes' : 'Semua resep'}</option>
          <option value="area">{region.shortName}</option>
          <option value="own">{en ? 'My recipes' : 'Resep saya'}</option>
        </select>
        <label className="check">
          <input type="checkbox" checked={limit} onChange={(e) => restrict(e.target.checked)} />
          {en ? 'Up to' : 'Maks.'} {format(budget)}
        </label>
      </div>
      <p className="muted" role="status">
        {feedback} {visible.length} {en ? 'recipes · Estimated costs' : 'resep · Perkiraan biaya'}
      </p>
      {!visible.length && (
        <div className="empty">
          <p>
            {en
              ? 'No matching recipes. Try fewer ingredients or clear your filters.'
              : 'Belum ada resep yang cocok. Coba kurangi bahan atau hapus filter.'}
          </p>
          <button className="link" onClick={clear}>
            {en ? 'Reset search' : 'Hapus filter'}
          </button>
        </div>
      )}
      <div className="catalog">
        {visible.slice(0, count).map((r, i) => (
          <div className="entry" key={r.id + '-' + i}>
            <button onClick={() => select(r)} className="row entry-open">
              <span>
                <strong>{name(r)}</strong>
                <span className="meta">
                  {r.region ? getRegion(r.region).shortName : r.regionLabel} · {r.cookTimeMinutes || '–'}{' '}
                  {en ? 'min' : 'menit'}
                </span>
                <span className="green">{costText(r)}</span>
              </span>
              <ChevronRight size={20} />
            </button>
            {custom.includes(r) && (
              <button
                className="icon danger"
                aria-label={(en ? 'Delete ' : 'Hapus ') + name(r)}
                onClick={() => {
                  fail(false)
                  open(r)
                }}
              >
                <Trash2 size={19} />
              </button>
            )}
          </div>
        ))}
      </div>
      {count < visible.length && (
        <button className="link" onClick={() => show(count + 18)}>
          {en ? 'More recipes' : 'Tampilkan lagi'}
        </button>
      )}
      {modal === 'write' && <RecipeForm region={region} en={en} close={() => open(null)} add={add} />}
      {modal?.id && (
        <Dialog title={en ? 'Delete recipe?' : 'Hapus resep?'} en={en} onClose={() => open(null)}>
          <p>{name(modal)}</p>
          {error && <p role="alert">{en ? 'Could not remove the recipe.' : 'Resep gagal dihapus.'}</p>}
          <div className="row">
            <button className="link" onClick={() => open(null)}>
              {en ? 'Cancel' : 'Batal'}
            </button>
            <button
              className="link danger"
              onClick={() => {
                if (persist(custom.filter((x) => x !== modal)))
                  notify(en ? 'Recipe deleted.' : 'Resep dihapus.')
                else fail(true)
              }}
            >
              {en ? 'Delete' : 'Hapus'}
            </button>
          </div>
        </Dialog>
      )}
    </section>
  )
}
