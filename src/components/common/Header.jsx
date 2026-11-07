/**
 * @fileoverview Component: Header
 * Top navigation bar with Brand Logo, Regional Pill Selector, Language Switcher,
 * Live 3-Minute Cooking Timer badge, and BYOK API Key trigger.
 */

import { MapPin, Globe, Timer, KeyRound, ChevronDown, Home } from 'lucide-react';

export default function Header({
  currentRegion,
  lang,
  onToggleLang,
  onOpenRegionModal,
  onOpenTimerModal,
  onOpenApiKeyModal,
  timerState,
  byokActive,
  view,
  onGoHome
}) {
  const isEn = lang === 'en';
  const mVal = Math.floor(timerState.secondsLeft / 60);
  const sVal = timerState.secondsLeft % 60;
  const mins = mVal < 10 ? `0${mVal}` : `${mVal}`;
  const secs = sVal < 10 ? `0${sVal}` : `${sVal}`;

  return (
    <header className="w-full max-w-4xl mx-auto px-3 sm:px-4 pt-3 pb-2 z-20 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-2 rounded-full bg-[#FFFDF7] border-2 border-[#1E293B] px-3.5 py-1.5 text-left hover:bg-[#FBCF0A]/25 transition-colors cursor-pointer"
          title={isEn ? 'Return to Home' : 'Kembali ke Beranda'}
        >
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#D2142A] text-white font-black text-xs">
            DC
          </span>
          <span className="font-black text-sm tracking-tight text-[#1E293B]">
            {isEn ? 'DORM CHEF' : 'RESEP ANAK KOS'}
          </span>
          {view !== 'landing' && (
            <Home size={14} className="text-[#1E293B]/60 ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenRegionModal}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#FBCF0A] border-2 border-[#1E293B] px-3.5 py-1.5 text-xs sm:text-sm font-black text-[#1E293B] hover:bg-[#f2c400] transition-colors cursor-pointer"
          title={isEn ? 'Change Dorm Region & Price Index' : 'Ganti Daerah Kos & Standar Harga'}
        >
          <MapPin size={15} className="text-[#D2142A] shrink-0" />
          <span>{currentRegion.shortName}</span>
          <ChevronDown size={14} className="text-[#1E293B]/70" />
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenTimerModal}
          className={`inline-flex items-center gap-1.5 rounded-full border-2 border-[#1E293B] px-3 py-1.5 text-xs font-black transition-colors cursor-pointer tabular-nums ${
            timerState.isRunning
              ? 'bg-[#00893A] text-white'
              : timerState.isFinished
                ? 'bg-[#D2142A] text-white'
                : 'bg-[#FFFDF7] text-[#1E293B] hover:bg-[#FBCF0A]/25'
          }`}
          title={isEn ? '3-Minute Instant Noodle Timer' : 'Stopwatch Masak Mie 3 Menit'}
        >
          <Timer size={15} />
          <span>
            {timerState.isRunning || timerState.secondsLeft < timerState.totalSeconds
              ? `${mins}:${secs}`
              : isEn
                ? '3m Timer'
                : 'Timer 3m'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleLang}
          className="inline-flex items-center gap-1 rounded-full bg-[#FFFDF7] border-2 border-[#1E293B] px-3 py-1.5 text-xs font-black text-[#1E293B] hover:bg-[#FBCF0A]/25 transition-colors cursor-pointer"
          title={isEn ? 'Switch to Bahasa Indonesia' : 'Ganti ke Bahasa Inggris (Global Dorm)'}
        >
          <Globe size={14} className="text-[#00893A]" />
          <span>{isEn ? 'EN' : 'ID'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenApiKeyModal}
          className={`inline-flex items-center gap-1 rounded-full border-2 border-[#1E293B] px-2.5 py-1.5 text-xs font-black transition-colors cursor-pointer ${
            byokActive
              ? 'bg-[#00893A] text-white'
              : 'bg-[#FFFDF7] text-[#1E293B] hover:bg-[#FBCF0A]/25'
          }`}
          title={
            byokActive
              ? isEn
                ? 'Custom Gemini Key Active'
                : 'API Key Pribadi Aktif'
              : isEn
                ? 'Optional: Bring Your Own Gemini Key'
                : 'Opsional: Gunakan API Key Sendiri (BYOK)'
          }
          aria-label={isEn ? 'API Key Settings' : 'Pengaturan API Key'}
        >
          <KeyRound size={14} />
          <span className="hidden sm:inline">
            {byokActive ? (isEn ? 'BYOK ON' : 'Key Aktif') : 'API'}
          </span>
        </button>
      </div>
    </header>
  );
}
