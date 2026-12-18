import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import {
  BookOpen,
  ChevronDown,
  MapPin,
  MessageCircle,
  Settings2,
  Timer,
  Wallet,
  WifiOff
} from 'lucide-react'
import { getRegion, money } from './domain/budget.js'
import { preference, remember } from './storage/local.js'
import { useAudioTimer } from './hooks/useAudioTimer.js'
import { RegionPicker, Settings } from './ui/Preferences.jsx'
import TimerPanel from './ui/Timer.jsx'
import Budget from './features/Budget.jsx'
import Cooking from './features/Cooking.jsx'

const Catalog = lazy(() => import('./features/Catalog.jsx'))
const Chat = lazy(() => import('./features/Chat.jsx'))

export default function App() {
  const [region, setRegion] = useState(() => getRegion(preference('user_region')))
  const [lang, setLang] = useState(() => (preference('user_lang') === 'en' ? 'en' : 'id'))
  const [ai, setAi] = useState({ enabled: false, key: '', persist: false })
  const [tab, setTab] = useState('budget')
  const [popup, open] = useState(null)
  const [warning, warn] = useState(false)
  const [offline, setOffline] = useState(!navigator.onLine)
  const [plans, savePlans] = useState({})
  const [cooking, cook] = useState(null)
  const timer = useAudioTimer()
  const en = lang === 'en'
  const content = useRef(null)
  const plan = plans[region.id] ?? { budget: region.defaultBudget, owned: [] }
  function updatePlan(patch) {
    savePlans({ ...plans, [region.id]: { ...plan, ...patch } })
  }
  function change(key, value) {
    try {
      remember(key, value)
    } catch {
      warn(true)
    }
  }
  function chooseArea(next) {
    setRegion(next)
    change('user_region', next.id)
    open(null)
    cook(null)
  }
  function setLanguage(next) {
    change('user_lang', next)
    setLang(next)
    cook(null)
  }
  function scrollToStart() {
    content.current.parentElement.scrollTo(0, 0)
    window.scrollTo(0, 0)
    content.current.focus({ preventScroll: true })
  }
  function go(next) {
    if (next === 'timer') return open('timer')
    setTab(next)
    cook(null)
    scrollToStart()
  }
  function showRecipe(recipe) {
    cook(recipe)
    scrollToStart()
  }
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  useEffect(() => {
    const connection = () => setOffline(!navigator.onLine)
    const failure = () => warn(true)
    window.addEventListener('online', connection)
    window.addEventListener('offline', connection)
    window.addEventListener('offline-cache-error', failure)
    return () => {
      window.removeEventListener('online', connection)
      window.removeEventListener('offline', connection)
      window.removeEventListener('offline-cache-error', failure)
    }
  }, [])
  const tabs = [
    ['budget', Wallet, en ? 'Budget' : 'Anggaran'],
    ['recipes', BookOpen, en ? 'Recipes' : 'Resep'],
    ['timer', Timer, timer.active ? timer.display : 'Timer'],
    ['chat', MessageCircle, en ? 'Ask' : 'Tanya']
  ]
  const shared = {
    region,
    en,
    lang,
    format: (n) => money(n, region, lang),
    ...plan,
    updatePlan,
    showRecipe
  }
  const close = () => open(null)
  return (
    <>
      <div className="page">
        <div className="awning" aria-hidden="true" />
        <header className="top">
          <button className="brand" onClick={() => go('budget')}>
            <span>Resep</span> Anak Kos
          </button>

          <div className="tools">
            <button
              className="area"
              onClick={() => open('region')}
              aria-label={(en ? 'Area, ' : 'Daerah, ') + region.shortName}
            >
              <MapPin size={17} />
              <span>{region.shortName}</span>
              <ChevronDown size={16} />
            </button>
            <button
              className="icon"
              aria-label={en ? 'Settings' : 'Pengaturan'}
              onClick={() => open('settings')}
            >
              <Settings2 size={21} />
            </button>
          </div>
        </header>
        {offline && (
          <div className="notice" role="status">
            <WifiOff size={18} />
            {en ? 'Offline · Using saved prices' : 'Tanpa internet · Pakai harga tersimpan'}
          </div>
        )}
        {warning && (
          <div className="notice" role="alert">
            {en
              ? 'Local storage unavailable. Some changes may be lost.'
              : 'Penyimpanan lokal bermasalah. Sebagian perubahan mungkin tidak tersimpan.'}
            <button className="link" onClick={() => warn(false)}>
              OK
            </button>
          </div>
        )}
        {!timer.left && (
          <div className="notice" role="status">
            {en ? 'Time is up' : 'Waktu habis'} {timer.title}
            <button className="link" onClick={() => timer.reset()}>
              {en ? 'Dismiss' : 'Tutup'}
            </button>
          </div>
        )}
        <main ref={content} tabIndex="-1">
          <Suspense
            fallback={
              <p className="notice" role="status">
                {en ? 'Loading…' : 'Memuat…'}
              </p>
            }
          >
            {cooking && (
              <Cooking
                {...shared}
                timer={timer}
                scrollToStart={scrollToStart}
                recipe={cooking}
                back={() => showRecipe(null)}
              />
            )}
            <div hidden={!!cooking}>
              {tab === 'budget' && <Budget {...shared} />}
              {tab === 'recipes' && <Catalog {...shared} />}
              {tab === 'chat' && (
                <Chat
                  key={region.id}
                  {...shared}
                  ai={ai}
                  offline={offline}
                  settings={() => open('settings')}
                />
              )}
            </div>
          </Suspense>
        </main>
      </div>
      <nav aria-label={en ? 'Main' : 'Utama'}>
        {tabs.map(([id, Icon, label]) => (
          <button
            key={id}
            aria-current={id === tab ? 'page' : undefined}
            onClick={() => go(id)}
            aria-label={id === 'timer' ? 'Timer ' + timer.display : undefined}
          >
            <Icon size={22} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      {popup === 'region' && <RegionPicker en={en} region={region} close={close} choose={chooseArea} />}
      {popup === 'settings' && (
        <Settings en={en} close={close} ai={ai} setAi={setAi} setLanguage={setLanguage} />
      )}
      {popup === 'timer' && <TimerPanel en={en} timer={timer} close={close} />}
    </>
  )
}
