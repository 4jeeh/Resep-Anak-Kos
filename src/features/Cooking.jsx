import { useState } from 'react'
import { ArrowLeft, Timer } from 'lucide-react'
import { cookOptions, inStock, toggleStock } from '../domain/budget.js'
import { Action, Heading } from '../ui/Controls.jsx'
import { Countdown } from '../ui/Timer.jsx'

export default function Cooking({
  recipe,
  back,
  region,
  en,
  lang,
  owned,
  updatePlan,
  format,
  budget,
  timer,
  scrollToStart
}) {
  const [step, move] = useState(-1)
  const [pantry, check] = useState([])
  const meal = recipe.mealId
    ? cookOptions(region.id, owned, lang).find((m) => m.id === recipe.mealId)
    : recipe
  const current = meal.steps[step]
  const stocks = recipe.mealId ? owned : pantry
  function toggle(id) {
    const next = toggleStock(stocks, id)
    if (recipe.mealId) updatePlan({ owned: next })
    else check(next)
  }
  const difference = budget - meal.cost
  const name = meal.title + ' · ' + (step + 1)
  function change(index) {
    move(index)
    scrollToStart()
  }
  return (
    <div className="board cooking">
      <div className="planner">
        <div className="yellow">
          <div>
            <button className="link" onClick={step >= 0 ? () => change(-1) : back}>
              <ArrowLeft size={18} />
              {step >= 0 ? (en ? 'Ingredients' : 'Bahan') : en ? 'Back' : 'Kembali'}
            </button>
            <h1>{meal.title}</h1>
            {meal.meta && <p>{meal.meta}</p>}
          </div>
          <img className="bowl" alt="" width="92" height="94" src="/bowl.svg" />
        </div>
      </div>
      <div className="results">
        {step === -1 ? (
          <>
            <Heading as="h2">{en ? 'What do you have?' : 'Ada apa di kos?'}</Heading>
            <p>
              {meal.description ||
                (en ? 'Tick the ingredients you have.' : 'Centang bahan yang sudah kamu punya.')}
            </p>
            <div className="checklist">
              {meal.items.map(({ id, name, price }) => (
                <label className="check" key={id}>
                  <input type="checkbox" checked={inStock(stocks, id)} onChange={() => toggle(id)} />
                  <span>{name}</span>
                  {price != null && (
                    <b>{inStock(stocks, id) ? (en ? 'On hand' : 'Sudah ada') : format(price)}</b>
                  )}
                </label>
              ))}
            </div>
            {recipe.mealId && (
              <div className="totals">
                <div className="row">
                  {en ? 'Budget' : 'Anggaran'}
                  <strong>{format(budget)}</strong>
                </div>
                <div className="row">
                  {en ? 'To spend' : 'Perlu belanja'}
                  <mark>{format(meal.cost)}</mark>
                </div>
                <div className={'row ' + (difference < 0 ? 'danger' : 'green')}>
                  {difference < 0 ? (en ? 'Short by' : 'Kurang') : en ? 'Left' : 'Sisa'}
                  <b>{format(Math.abs(difference))}</b>
                </div>
              </div>
            )}
            {!recipe.mealId && meal.minutes > 0 && (
              <button className="link" onClick={() => timer.start(meal.minutes * 60, meal.title)}>
                <Timer size={18} />
                {en ? 'Recipe timer' : 'Timer resep'} · {meal.minutes} {en ? 'min' : 'menit'}
              </button>
            )}
            <Action onClick={() => change(0)}>{en ? 'View cooking steps' : 'Lihat cara masak'}</Action>
          </>
        ) : (
          <>
            <Heading as="h2">
              {en ? 'Step ' : 'Langkah '}
              {step + 1}
              {en ? ' of ' : ' dari '}
              {meal.steps.length}
            </Heading>
            <progress
              className="step-progress"
              value={step + 1}
              max={meal.steps.length}
              aria-label={en ? 'Cooking progress' : 'Progres memasak'}
            />
            <p className="instruction" aria-live="polite">
              {current.text}
            </p>
            {timer.title === name && timer.active ? (
              <Countdown timer={timer} en={en} />
            ) : (
              current.seconds > 0 && (
                <button className="secondary" onClick={() => timer.start(current.seconds, name)}>
                  <Timer size={18} />
                  {timer.until
                    ? en
                      ? 'Replace timer'
                      : 'Ganti timer'
                    : en
                      ? 'Start timer'
                      : 'Mulai timer'}{' '}
                  · {Math.floor(current.seconds / 60)}:{String(current.seconds % 60).padStart(2, '0')}
                </button>
              )
            )}
            {meal.steps[step + 1] && (
              <div className="up-next">
                <h3>{en ? 'Up next' : 'Selanjutnya'}</h3>
                <p>{meal.steps[step + 1].text}</p>
              </div>
            )}
            {step > 0 && (
              <button className="link" onClick={() => change(step - 1)}>
                <ArrowLeft size={17} />
                {en ? 'Previous step' : 'Langkah sebelumnya'}
              </button>
            )}
            {step === meal.steps.length - 1 ? (
              <Action onClick={back}>{en ? 'Done' : 'Selesai'}</Action>
            ) : (
              <Action onClick={() => change(step + 1)}>{en ? 'Next step' : 'Langkah berikutnya'}</Action>
            )}
          </>
        )}
      </div>
    </div>
  )
}
