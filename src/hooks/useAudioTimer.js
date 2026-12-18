import { useEffect, useRef, useState } from 'react'
import { secondsLeft } from '../domain/inputs.js'

function alarm(ctx) {
  for (const [index, note] of [523, 659, 784, 1047, 784, 1047].entries()) {
    const osc = ctx.createOscillator()
    const volume = ctx.createGain()
    const start = ctx.currentTime + index * 0.16
    osc.type = 'triangle'
    osc.frequency.value = note
    volume.gain.setValueAtTime(0.16, start)
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.14)
    osc.connect(volume).connect(ctx.destination)
    osc.start(start)
    osc.stop(start + 0.15)
  }
}

export function useAudioTimer() {
  const [state, set] = useState({ total: 180, left: 180, until: 0, title: '' })
  const audio = useRef(null)
  const [silent, setSilent] = useState(false)

  async function enableAudio(preview = false) {
    try {
      const ctx = (audio.current ??= new AudioContext())
      await ctx.resume()
      if (preview) alarm(ctx)
      setSilent(false)
    } catch {
      setSilent(true)
    }
  }
  useEffect(
    () => () => {
      audio.current?.close()
    },
    []
  )
  useEffect(() => {
    if (!state.until) return
    function tick() {
      const left = secondsLeft(state.until)
      if (!left) {
        clearInterval(interval)
        document.removeEventListener('visibilitychange', tick)
        if (audio.current?.state === 'running') alarm(audio.current)
        else setSilent(true)
      }
      set((v) =>
        v.until === state.until && v.left !== left ? { ...v, left, until: left ? v.until : 0 } : v
      )
    }
    const interval = setInterval(tick, 250)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [state.until])
  function start(seconds = state.left || state.total, title = state.title) {
    enableAudio()
    set({
      title,
      started: true,
      until: Date.now() + seconds * 1000,
      left: seconds,
      total: title === state.title && seconds === state.left ? state.total : seconds
    })
  }
  const pause = () => set({ ...state, left: secondsLeft(state.until), until: 0 })
  const reset = (seconds) =>
    set({
      total: seconds || state.total,
      left: seconds || state.total,
      until: 0,
      title: seconds ? '' : state.title
    })
  const display = [Math.floor(state.left / 60), state.left % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
  return {
    ...state,
    start,
    pause,
    reset,
    display,
    silent,
    preview: () => enableAudio(true),
    active: !!state.started
  }
}
