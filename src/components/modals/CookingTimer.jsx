/**
 * @fileoverview Modal: CookingTimer
 * 3-minute retro instant noodle countdown timer using native <dialog closedby="any">
 * and synthesized Web Audio API analog bleeps.
 */

import { useEffect, useRef } from 'react';
import { Timer, Play, Pause, RotateCcw, Volume2, X, Flame } from 'lucide-react';

export default function CookingTimer({
  isOpen,
  onClose,
  timerState,
  lang
}) {
  const dialogRef = useRef(null);
  const isEn = lang === 'en';
  const {
    secondsLeft,
    totalSeconds,
    isRunning,
    isFinished,
    activeRecipeTitle,
    startTimer,
    pauseTimer,
    resetTimer,
    playAlarmMelody
  } = timerState;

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

  const mVal = Math.floor(secondsLeft / 60);
  const sVal = secondsLeft % 60;
  const mins = mVal < 10 ? `0${mVal}` : `${mVal}`;
  const secs = sVal < 10 ? `0${sVal}` : `${sVal}`;
  const progressPct =
    totalSeconds > 0 ? Math.min(100, Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100)) : 0;

  const presets = [
    { label: isEn ? '2m (Al Dente / Nyemek)' : '2 Menit (Mie Nyemek)', seconds: 120 },
    { label: isEn ? '3m (Classic Indomie)' : '3 Menit (Standar Indomie)', seconds: 180 },
    { label: isEn ? '5m (Soft Boiled Egg)' : '5 Menit (Telur Setengah Matang)', seconds: 300 },
    { label: isEn ? '8m (Seblak / Soup)' : '8 Menit (Seblak / Sup)', seconds: 480 }
  ];

  return (
    <dialog
      ref={dialogRef}
      {...{ closedby: 'any' }}
      aria-labelledby="cooking-timer-title"
      onClose={onClose}
      onClick={handleDialogClick}
      className="w-[92vw] max-w-md rounded-2xl bg-[#FFFDF7] p-0 text-[#1E293B] border-2 border-[#1E293B]"
    >
      <div className="p-6 text-center">
        <div className="flex items-center justify-between rounded-xl bg-[#1E293B]/5 px-4 py-3">
          <h2
            id="cooking-timer-title"
            className="text-lg font-black text-[#D2142A] flex items-center gap-2"
          >
            <Timer size={20} />
            {isEn ? 'Instant Noodle Timer' : 'Stopwatch Masak Mie'}
          </h2>
          <form method="dialog">
            <button
              type="submit"
              aria-label={isEn ? 'Close timer' : 'Tutup timer'}
              className="rounded-xl p-1.5 text-[#1E293B]/70 hover:bg-[#1E293B]/10 hover:text-[#1E293B] cursor-pointer"
            >
              <X size={18} />
            </button>
          </form>
        </div>

        {activeRecipeTitle && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#FBCF0A]/30 px-3.5 py-1 text-xs font-black text-[#1E293B]">
            <Flame size={14} className="text-[#D2142A]" />
            <span>{activeRecipeTitle}</span>
          </div>
        )}

        <div className="my-5 rounded-2xl bg-[#1E293B] p-6 text-white border-2 border-[#FBCF0A]">
          <div className="text-6xl font-black tracking-tight tabular-nums text-[#FBCF0A]">
            {mins}:{secs}
          </div>
          <p className="mt-2 text-xs font-bold text-white/80">
            {isFinished
              ? isEn
                ? 'NOODLES READY! Lift and drain now!'
                : 'MATANG! Angkat & tiriskan sekarang biar gak mekar!'
              : isRunning
                ? isEn
                  ? 'Simmering on stove...'
                  : 'Sedang merebus... jangan ditinggal tidur!'
                : isEn
                  ? 'Ready to start countdown'
                  : 'Siap mulai hitung mundur'}
          </p>
          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full bg-[#00893A] transition-[width] duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-center gap-3">
          {!isRunning ? (
            <button
              type="button"
              onClick={() => startTimer()}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#00893A] px-5 py-3 text-sm font-black text-white hover:bg-[#007030] transition-colors cursor-pointer"
            >
              <Play size={18} />
              {secondsLeft === 0
                ? isEn
                  ? 'Restart'
                  : 'Ulangi'
                : isEn
                  ? 'Start Timer'
                  : 'Mulai Masak'}
            </button>
          ) : (
            <button
              type="button"
              onClick={pauseTimer}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#D2142A] px-5 py-3 text-sm font-black text-white hover:bg-[#b01123] transition-colors cursor-pointer"
            >
              <Pause size={18} />
              {isEn ? 'Pause' : 'Jeda'}
            </button>
          )}

          <button
            type="button"
            onClick={() => resetTimer()}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white border-2 border-[#1E293B]/20 px-4 py-3 text-sm font-black text-[#1E293B] hover:border-[#1E293B] transition-colors cursor-pointer"
            title={isEn ? 'Reset timer' : 'Reset waktu'}
          >
            <RotateCcw size={16} />
            Reset
          </button>

          <button
            type="button"
            onClick={playAlarmMelody}
            className="inline-flex items-center justify-center rounded-full bg-[#FBCF0A]/30 p-3 text-[#1E293B] hover:bg-[#FBCF0A] transition-colors cursor-pointer"
            title={isEn ? 'Test retro alarm sound' : 'Tes bunyi alarm retro'}
            aria-label={isEn ? 'Test alarm sound' : 'Tes bunyi alarm'}
          >
            <Volume2 size={18} />
          </button>
        </div>

        <div className="mt-5 text-left">
          <p className="text-xs font-black text-[#1E293B]/70 mb-2">
            {isEn ? 'Quick Presets:' : 'Pilih Durasi Cepat:'}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {presets.map((p) => (
              <button
                key={p.seconds}
                type="button"
                onClick={() => resetTimer(p.seconds)}
                className={`rounded-xl px-3 py-2 text-xs font-bold border-2 text-left transition-colors cursor-pointer tabular-nums ${
                  totalSeconds === p.seconds
                    ? 'bg-[#FBCF0A]/35 border-[#D2142A] text-[#1E293B] font-black'
                    : 'bg-white border-[#1E293B]/15 text-[#1E293B]/80 hover:border-[#1E293B]/40'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </dialog>
  );
}
