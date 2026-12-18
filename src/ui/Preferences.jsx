import { useState } from 'react'
import { validKey } from '../domain/key.js'
import { Check } from 'lucide-react'
import { regions } from '../domain/budget.js'
import { Dialog, Action } from './Controls.jsx'

export function RegionPicker({ region, en, close, choose }) {
  return (
    <Dialog title={en ? 'Choose an area' : 'Pilih daerah'} en={en} onClose={close}>
      <p>
        {en
          ? 'Local estimates are used for comparisons.'
          : 'Perbandingan memakai perkiraan harga daerah ini.'}
      </p>
      <div className="options">
        {regions.map((r) => (
          <button key={r.id} aria-pressed={r.id === region.id} onClick={() => choose(r)}>
            {en ? r.nameEn : r.name}
            {r.id === region.id && <Check size={20} />}
          </button>
        ))}
      </div>
    </Dialog>
  )
}

export function Settings({ en, close, setLanguage, ai, setAi }) {
  const [active, toggle] = useState(ai.enabled)
  const [key, edit] = useState(ai.key)
  const [failed, fail] = useState(false)
  const [saved, update] = useState(() => {
    try {
      return !!localStorage.getItem('dorm_chef_byok')
    } catch {
      return false
    }
  })
  const [persist, keep] = useState(ai.persist)
  const invalid = active && !!key.trim() && !validKey(key.trim())
  function remove() {
    try {
      localStorage.removeItem('dorm_chef_byok')
      update(false)
      edit('')
      keep(false)
      setAi({ key: '', enabled: false, persist: false })
      toggle(false)
      fail(false)
    } catch {
      fail(true)
    }
  }
  function save(e) {
    e.preventDefault()
    if (invalid) return
    const clean = key.trim()
    try {
      if (active && clean && persist) localStorage.setItem('dorm_chef_byok', clean)
      else if (active && clean && !persist && saved) localStorage.removeItem('dorm_chef_byok')
    } catch {
      fail(true)
      return
    }
    setAi({ enabled: active, key: active ? clean : '', persist: active && persist })
    close()
  }
  return (
    <Dialog title={en ? 'Settings' : 'Pengaturan'} en={en} onClose={close}>
      <label className="field">
        {en ? 'Language' : 'Bahasa'}
        <select value={en ? 'en' : 'id'} onChange={(e) => setLanguage(e.target.value)}>
          <option value="id">Bahasa Indonesia</option>
          <option value="en">English</option>
        </select>
      </label>
      <form onSubmit={save} className="stack">
        <label className="check">
          <input type="checkbox" checked={active} onChange={(e) => toggle(e.target.checked)} />
          {en ? 'Use Gemini for cooking tips' : 'Gunakan Gemini untuk tips memasak'}
        </label>
        <p>
          {en
            ? 'By default, answers come from the local catalog. Gemini sends your question, recent chat and optional key through our server to Google. Your provider may charge for usage.'
            : 'Secara bawaan, jawaban berasal dari katalog lokal. Jika Gemini aktif, pertanyaan, riwayat terbaru dan kunci yang dipakai dikirim melalui server aplikasi ke Google. Biaya bisa berlaku.'}
        </p>
        {active && (
          <>
            <label className="field">
              {en ? 'Personal key (optional)' : 'Kunci pribadi (opsional)'}
              <input
                type="password"
                autoComplete="off"
                value={key}
                maxLength="259"
                aria-invalid={invalid}
                placeholder={en ? 'Use server key' : 'Pakai kunci server'}
                onChange={(e) => edit(e.target.value)}
              />
            </label>
            {invalid && (
              <p role="alert">
                {en ? 'Check the format of your key.' : 'Periksa format kunci pribadi.'}
              </p>
            )}
            <label className="check">
              <input type="checkbox" checked={persist} onChange={(e) => keep(e.target.checked)} />
              {en ? 'Remember key on this device' : 'Simpan kunci di perangkat ini'}
            </label>
          </>
        )}
        {saved && (
          <div>
            <p>
              {en
                ? 'A stored key is used only after you select it.'
                : 'Kunci tersimpan hanya dipakai setelah kamu memilihnya.'}
            </p>
            {active && (
              <button
                type="button"
                className="link"
                onClick={() => {
                  try {
                    edit(localStorage.getItem('dorm_chef_byok') || '')
                    keep(true)
                  } catch {
                    fail(true)
                  }
                }}
              >
                {en ? 'Use stored key' : 'Pakai kunci tersimpan'}
              </button>
            )}
            <button type="button" className="link danger" onClick={remove}>
              {en ? 'Delete stored key' : 'Hapus kunci tersimpan'}
            </button>
          </div>
        )}
        {failed && (
          <p role="alert">
            {en
              ? 'Cannot change storage. Check your browser.'
              : 'Penyimpanan gagal diubah. Periksa izin browser.'}
          </p>
        )}
        <Action type="submit" disabled={invalid}>
          {en ? 'Save settings' : 'Simpan pengaturan'}
        </Action>
      </form>
    </Dialog>
  )
}
