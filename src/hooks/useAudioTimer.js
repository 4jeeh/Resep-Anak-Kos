/**
 * @fileoverview Hook: useAudioTimer
 * 3-minute retro instant noodle countdown timer with native Web Audio API
 * synthesized chiptune/analog alarm bleeps (zero external audio dependencies).
 */

import { useState, useEffect, useRef, useCallback } from 'react';

export function useAudioTimer(defaultSeconds = 180) {
  const [totalSeconds, setTotalSeconds] = useState(defaultSeconds);
  const [secondsLeft, setSecondsLeft] = useState(defaultSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [activeRecipeTitle, setActiveRecipeTitle] = useState('');
  const audioCtxRef = useRef(null);

  const getAudioContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  /**
   * Plays a short retro click/beep when starting or pausing.
   */
  const playClickBeep = useCallback(
    (freq = 660) => {
      try {
        const ctx = getAudioContext();
        if (!ctx) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.09);
      } catch {
        // Ignore if audio blocked
      }
    },
    [getAudioContext]
  );

  /**
   * Plays a cheerful retro 4-note Indomie-ready alarm melody when timer hits 00:00.
   */
  const playAlarmMelody = useCallback(() => {
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5]; // C5 E5 G5 C6 G5 C6
      notes.forEach((freq, idx) => {
        const startTime = ctx.currentTime + idx * 0.14;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime);
        gain.gain.setValueAtTime(0.16, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + 0.12);
      });
    } catch {
      // Ignore if audio blocked
    }
  }, [getAudioContext]);

  useEffect(() => {
    if (!isRunning) return undefined;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsRunning(false);
          setIsFinished(true);
          playAlarmMelody();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, playAlarmMelody]);

  const startTimer = useCallback(
    (customSeconds, recipeTitle = '') => {
      if (typeof customSeconds === 'number' && customSeconds > 0) {
        setTotalSeconds(customSeconds);
        setSecondsLeft(customSeconds);
      } else if (secondsLeft === 0) {
        setSecondsLeft(totalSeconds);
      }
      if (recipeTitle) {
        setActiveRecipeTitle(recipeTitle);
      }
      setIsFinished(false);
      setIsRunning(true);
      playClickBeep(880);
    },
    [playClickBeep, secondsLeft, totalSeconds]
  );

  const pauseTimer = useCallback(() => {
    setIsRunning(false);
    playClickBeep(440);
  }, [playClickBeep]);

  const resetTimer = useCallback(
    (newDurationSeconds) => {
      const target = typeof newDurationSeconds === 'number' ? newDurationSeconds : totalSeconds;
      setIsRunning(false);
      setIsFinished(false);
      setTotalSeconds(target);
      setSecondsLeft(target);
      playClickBeep(520);
    },
    [playClickBeep, totalSeconds]
  );

  return {
    secondsLeft,
    totalSeconds,
    isRunning,
    isFinished,
    activeRecipeTitle,
    setActiveRecipeTitle,
    startTimer,
    pauseTimer,
    resetTimer,
    playAlarmMelody
  };
}
