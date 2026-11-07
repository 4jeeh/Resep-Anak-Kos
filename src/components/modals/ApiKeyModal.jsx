/**
 * @fileoverview Modal: ApiKeyModal
 * Optional Bring-Your-Own-Key (BYOK) modal using native <dialog closedby="any">.
 * Stores user's custom Gemini API key strictly in browser localStorage.
 */

import { useState, useEffect, useRef } from 'react';
import { KeyRound, ShieldCheck, Trash2, Check, X, ExternalLink } from 'lucide-react';

export default function ApiKeyModal({
  isOpen,
  onClose,
  byokKey,
  onSaveKey,
  lang
}) {
  const dialogRef = useRef(null);
  const [draftKey, setDraftKey] = useState(byokKey || '');
  const [savedNotice, setSavedNotice] = useState(false);
  const isEn = lang === 'en';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleDialogClick = (event) => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const isInDialog =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!isInDialog) {
      dialog.close();
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    onSaveKey(draftKey.trim());
    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 800);
  };

  const handleClear = () => {
    setDraftKey('');
    onSaveKey('');
  };

  return (
    <dialog
      ref={dialogRef}
      {...{ closedby: 'any' }}
      aria-labelledby="apikey-modal-title"
      onClose={onClose}
      onClick={handleDialogClick}
      className="w-[92vw] max-w-md rounded-2xl bg-[#FFFDF7] p-0 text-[#1E293B] border-2 border-[#1E293B]"
    >
      <div className="p-6 text-left">
        <div className="flex items-start justify-between gap-3 rounded-xl bg-[#1E293B]/5 p-4">
          <div>
            <h2
              id="apikey-modal-title"
              className="text-lg font-black text-[#D2142A] flex items-center gap-2"
            >
              <KeyRound size={20} />
              {isEn ? 'BYOK: Custom Gemini API Key' : 'Pengaturan API Key Mandiri (BYOK)'}
            </h2>
            <p className="mt-1 text-xs font-bold text-[#1E293B]/75">
              {isEn
                ? 'Optional: Bypass the 5 req/min public rate limit with your own free key.'
                : 'Opsional: Gunakan API Key Gemini pribadimu untuk akses tanpa batas kuota publik.'}
            </p>
          </div>
          <form method="dialog">
            <button
              type="submit"
              aria-label={isEn ? 'Close API Key settings' : 'Tutup pengaturan API Key'}
              className="rounded-xl p-1.5 text-[#1E293B]/70 hover:bg-[#1E293B]/10 hover:text-[#1E293B] cursor-pointer"
            >
              <X size={18} />
            </button>
          </form>
        </div>

        <div className="mt-4 rounded-xl bg-[#00893A]/10 border-2 border-[#00893A]/30 p-3.5 text-xs font-bold text-[#1E293B] space-y-1.5">
          <div className="flex items-center gap-1.5 text-[#00893A] font-black">
            <ShieldCheck size={16} />
            <span>
              {isEn
                ? 'Zero-Cost & Zero-Leak Architecture'
                : 'Arsitektur Anti-Bocor & 100% Gratis'}
            </span>
          </div>
          <p className="text-[#1E293B]/80 leading-relaxed">
            {isEn
              ? 'Dorm Chef works out-of-the-box using our serverless proxy + 115+ offline regional recipes. If you add a personal key here, it stays strictly in your browser localStorage.'
              : 'Aplikasi ini sudah berjalan otomatis dengan Serverless Proxy + 115+ Resep Regional Offline tanpa perlu API key. Jika kamu mengisi key sendiri, key hanya disimpan di localStorage perangkatmu.'}
          </p>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="byok-input"
              className="block text-xs font-black text-[#1E293B] mb-1.5"
            >
              Google Gemini API Key (AIzaSy...)
            </label>
            <input
              id="byok-input"
              type="password"
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder={isEn ? 'Paste your AIzaSy... key (optional)' : 'Tempel key AIzaSy... (opsional)'}
              className="w-full rounded-xl border-2 border-[#1E293B]/20 bg-white px-3.5 py-2.5 text-sm font-bold text-[#1E293B] focus:border-[#D2142A] focus:outline-none"
            />
          </div>

          <a
            href="https://aistudio.google.com/app/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-black text-[#00893A] hover:underline"
          >
            <span>
              {isEn
                ? 'Get a 100% free Gemini API Key from Google AI Studio'
                : 'Dapatkan Gemini API Key Gratis (Rp 0) di Google AI Studio'}
            </span>
            <ExternalLink size={13} />
          </a>

          <div className="flex items-center justify-end gap-2 pt-2">
            {byokKey && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 rounded-full bg-red-100 px-4 py-2 text-xs font-black text-[#D2142A] hover:bg-red-200 transition-colors cursor-pointer"
              >
                <Trash2 size={14} />
                {isEn ? 'Remove Key' : 'Hapus Key'}
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#D2142A] px-5 py-2.5 text-xs font-black text-white hover:bg-[#b01123] transition-colors cursor-pointer"
            >
              <Check size={15} />
              {savedNotice
                ? isEn
                  ? 'Saved!'
                  : 'Tersimpan!'
                : isEn
                  ? 'Save Key'
                  : 'Simpan Key'}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
