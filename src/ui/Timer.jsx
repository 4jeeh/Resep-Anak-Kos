import { Pause, Play, RotateCcw, Volume2 } from 'lucide-react'
import { Dialog } from './Controls.jsx'

export function Countdown({ timer, en }) {
  const { until, display, left, pause, start } = timer
  return (
    <div className="clock">
      <div>
        <div className="digits" role="timer">
          {display}
        </div>
        <span>{!left ? (en ? 'Time is up' : 'Waktu habis') : en ? 'Remaining' : 'Sisa waktu'}</span>
      </div>
      <button className="secondary" onClick={until ? pause : () => start()}>
        {until ? <Pause size={20} /> : <Play size={20} />}
        {until ? (en ? 'Pause' : 'Jeda') : en ? 'Start' : 'Mulai'}
      </button>
    </div>
  )
}

export default function Timer({ timer, en, close }) {
  return (
    <Dialog title={en ? 'Kitchen timer' : 'Timer masak'} en={en} onClose={close}>
      {timer.title && <p>{timer.title}</p>}
      <Countdown timer={timer} en={en} />
      <div className="row">
        <button className="link" onClick={() => timer.reset()}>
          <RotateCcw size={17} />
          {en ? 'Reset' : 'Atur ulang'}
        </button>
        <button className="link" onClick={timer.preview}>
          <Volume2 size={19} />
          {en ? 'Test alarm' : 'Tes bunyi'}
        </button>
      </div>
      {timer.silent && (
        <p role="alert">
          {en ? 'Sound unavailable. Watch the timer.' : 'Suara tidak tersedia. Perhatikan layar timer.'}
        </p>
      )}
      <p>{en ? 'Set a new duration' : 'Pilih durasi baru'}</p>
      <div className="presets">
        {[2, 3, 5, 8].map((n) => (
          <button className="secondary" key={n} onClick={() => timer.reset(n * 60)}>
            {n} {en ? 'min' : 'menit'}
          </button>
        ))}
      </div>
      <form
        className="inline-row mt-4"
        onSubmit={(e) => {
          e.preventDefault()
          timer.reset(Number(new FormData(e.currentTarget).get('minutes')) * 60)
        }}
      >
        <input
          type="number"
          name="minutes"
          min="1"
          max="180"
          required
          aria-label={en ? 'Minutes' : 'Menit'}
          placeholder={en ? 'Minutes' : 'Menit'}
        />
        <button className="link" type="submit">
          {en ? 'Set' : 'Atur'}
        </button>
      </form>
    </Dialog>
  )
}
