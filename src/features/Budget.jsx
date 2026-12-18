import { useState } from 'react'
import { Carrot, ChevronDown, Pencil, Plus } from 'lucide-react'
import { compareMeals, cookOptions, unit, inStock, toggleStock } from '../domain/budget.js'
import { amountInput } from '../domain/inputs.js'
import { Action, Dialog, Heading, MealIcon } from '../ui/Controls.jsx'

function BudgetEditor({ budget, en, region, format, updatePlan, close }) {
  const factor = unit(region)
  const [raw, edit] = useState(String(budget / factor))
  const amount = amountInput(raw, factor)
  const options = factor === 1 ? [5000, 8000, 12000, 15000] : [200, 300, 500, 1000]
  return (
    <Dialog title={en ? 'Budget per meal' : 'Anggaran sekali makan'} en={en} onClose={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          if (amount !== null) {
            updatePlan({ budget: amount })
            close()
          }
        }}
      >
        <label className="field">
          {en ? 'Amount' : 'Nominal'} ({region.currency})
          <input
            inputMode={factor === 1 ? 'numeric' : 'decimal'}
            value={raw}
            onChange={(e) => edit(e.target.value)}
            onFocus={(e) => e.currentTarget.select()}
            required
            maxLength={14}
            aria-invalid={amount === null}
          />
        </label>
        {amount === null && (
          <p role="alert">
            {en ? 'Enter a valid amount, zero or above.' : 'Masukkan angka yang valid, minimal nol.'}
          </p>
        )}
        <div className="presets">
          {options.map((value) => (
            <button
              className="secondary"
              type="button"
              key={value}
              aria-pressed={value === amount}
              onClick={() => edit(String(value / factor))}
            >
              {format(value)}
            </button>
          ))}
        </div>
        <input
          aria-label={en ? 'Quick amount' : 'Atur cepat'}
          type="range"
          min={0}
          max={region.maxBudget}
          step={region.stepBudget}
          value={Math.min(amount ?? 0, region.maxBudget)}
          onChange={(e) => edit(String(Number(e.target.value) / factor))}
        />
        <Action type="submit" disabled={amount === null}>
          {en ? 'Apply budget' : 'Pakai anggaran'} {amount !== null && format(amount)}
        </Action>
      </form>
    </Dialog>
  )
}

function Pantry({ region, owned, lang, en, close, updatePlan }) {
  const [checked, set] = useState(owned)
  const [query, search] = useState('')
  const items = [
    ...new Map(
      cookOptions(region.id, [], lang)
        .flatMap((m) => m.items)
        .map((i) => [i.id, i])
    ).values()
  ]
  const filtered = items.filter((i) => i.name.toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <Dialog en={en} title={en ? 'Ingredients on hand' : 'Bahan yang ada di kos'} onClose={close}>
      <p>
        {en
          ? 'Tick only quantities you already have.'
          : 'Centang jika jumlahnya cukup untuk satu resep.'}
      </p>
      <input
        className="my-3"
        type="search"
        aria-label={en ? 'Find ingredient' : 'Cari bahan'}
        placeholder={en ? 'Find ingredient' : 'Cari bahan'}
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      <div className="scroll-list">
        {filtered.map((item) => (
          <label className="check" key={item.id}>
            <input
              type="checkbox"
              checked={inStock(checked, item.id)}
              onChange={() => set(toggleStock(checked, item.id))}
            />
            {item.name}
          </label>
        ))}
        {!filtered.length && <p>{en ? 'No matching ingredients.' : 'Bahan belum ada di daftar.'}</p>}
      </div>
      <button className="link" disabled={!checked.length} onClick={() => set([])}>
        {en ? 'Clear all' : 'Hapus pilihan'}
      </button>
      <Action
        onClick={() => {
          updatePlan({ owned: checked })
          close()
        }}
      >
        {en ? 'Update costs' : 'Hitung biaya'}
      </Action>
    </Dialog>
  )
}

function Offer({ meal, cook, min, format, budget, en, owned }) {
  const label = cook ? (en ? 'Cook at home' : 'Masak sendiri') : en ? 'Buy nearby' : 'Beli jadi'
  if (!meal)
    return (
      <div className="unavailable">
        <b>{label}</b>
        <p>
          {min === null
            ? en
              ? 'No data yet'
              : 'Belum ada data'
            : (en ? 'Short by ' : 'Kurang ') +
              format(min - budget) +
              (en ? ' · From ' : ' · Mulai ') +
              format(min)}
        </p>
      </div>
    )
  return (
    <details className="offer">
      <summary>
        <MealIcon cook={cook} />
        <span className="info">
          <span className="row">
            <b>{label}</b>
            <strong>{format(meal.cost)}</strong>
          </span>
          <span className="dish">{meal.title}</span>
          <span className="row muted">
            {en ? 'Left' : 'Sisa'} {format(budget - meal.cost)}
            <ChevronDown size={17} />
          </span>
        </span>
      </summary>
      <div className="breakdown">
        {meal.place && <p>{meal.place}</p>}
        {meal.items.map((i) => (
          <div className="row" key={i.id}>
            <span>{i.name}</span>
            <b>{cook && inStock(owned, i.id) ? (en ? 'On hand' : 'Sudah ada') : format(i.price)}</b>
          </div>
        ))}
      </div>
    </details>
  )
}

export default function Budget(props) {
  const { region, budget, format, en, lang, owned, showRecipe } = props
  const [editing, edit] = useState(null)
  const { buy, cook, minBuy, minCook } = compareMeals(region.id, budget, owned, lang)
  const diff = buy && cook ? buy.cost - cook.cost : 0
  const close = () => edit(null)
  return (
    <div className="board">
      <div className="planner">
        <div className="yellow">
          <button className="amount" onClick={() => edit('amount')}>
            <span>{en ? 'Budget per meal' : 'Anggaran sekali makan'}</span>
            <strong className={format(budget).length > 8 ? 'large-amount' : ''}>
              {format(budget)}
              <Pencil size={19} />
            </strong>
          </button>
          <img className="bowl" src="/bowl.svg" width="100" height="102" alt="" />
        </div>
        <button className="stock row" onClick={() => edit('pantry')}>
          <span className="inline-row">
            <Carrot size={22} />
            {en ? 'Ingredients on hand' : 'Bahan yang ada di kos'}
            {owned.length ? ' (' + owned.length + ')' : ''}
          </span>
          {owned.length ? <Pencil size={18} /> : <Plus size={22} />}
        </button>
        <p className="desktop-hint">
          {en
            ? 'Tick what you have to see how much you still need to spend.'
            : 'Centang bahan yang sudah ada supaya biaya belanja ikut berkurang.'}
        </p>
      </div>
      <div className="results">
        <Heading>{en ? 'Buy or cook?' : 'Beli atau masak?'}</Heading>
        {!cook && !buy && (
          <p className="empty" role="status">
            {en
              ? 'Nothing fits this budget yet. Check your pantry for ingredients.'
              : 'Belum ada menu yang masuk anggaran. Coba cek bahan di kos.'}
          </p>
        )}
        <Offer key={'buy' + buy?.id} meal={buy} min={minBuy} {...props} />
        <Offer key={'cook' + cook?.id} meal={cook} min={minCook} cook {...props} />
        {buy && cook && (
          <div className="savings" role="status">
            {diff === 0 ? (
              en ? (
                'Both cost the same'
              ) : (
                'Biayanya sama'
              )
            ) : (
              <>
                {diff > 0
                  ? en
                    ? 'Cooking saves '
                    : 'Masak lebih murah '
                  : en
                    ? 'Buying saves '
                    : 'Beli lebih murah '}
                <mark>{format(Math.abs(diff))}</mark>
              </>
            )}
          </div>
        )}
        {cook ? (
          <Action onClick={() => showRecipe({ mealId: cook.id })}>
            {en ? 'View cooking steps' : 'Lihat cara masak'}
          </Action>
        ) : (
          <Action onClick={() => edit('pantry')}>{en ? 'Check ingredients' : 'Cek bahan di kos'}</Action>
        )}
        <p className="foot">{en ? 'Prices may vary by shop.' : 'Harga bisa berbeda di tiap warung.'}</p>
      </div>
      {editing === 'amount' && <BudgetEditor {...props} close={close} />}
      {editing === 'pantry' && <Pantry {...props} close={close} />}
    </div>
  )
}
