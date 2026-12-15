// Synthesized tactile UI sound effects using Web Audio API (zero external audio files needed)

let audioCtx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioContextClass) return null
    audioCtx = new AudioContextClass()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.14,
  delay = 0
) {
  const ctx = getCtx()
  if (!ctx) return
  const now = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, now)

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + duration + 0.02)
}

export const soundFX = {
  tap(enabled: boolean) {
    if (!enabled) return
    playTone(520, 0.06, 'triangle', 0.08)
  },
  correct(enabled: boolean) {
    if (!enabled) return
    // Cheerful ascending two-note chime (Duolingo-inspired feel)
    playTone(587.33, 0.12, 'sine', 0.14, 0) // D5
    playTone(880, 0.22, 'sine', 0.15, 0.09) // A5
  },
  pairMatch(enabled: boolean) {
    if (!enabled) return
    playTone(659.25, 0.1, 'triangle', 0.11, 0) // E5
    playTone(783.99, 0.14, 'triangle', 0.12, 0.07) // G5
  },
  wrong(enabled: boolean) {
    if (!enabled) return
    playTone(220, 0.14, 'sawtooth', 0.08, 0)
    playTone(175, 0.2, 'sawtooth', 0.08, 0.1)
  },
  victory(enabled: boolean) {
    if (!enabled) return
    // Bright triumphant C major arpeggio
    playTone(523.25, 0.14, 'triangle', 0.14, 0) // C5
    playTone(659.25, 0.14, 'triangle', 0.14, 0.1) // E5
    playTone(783.99, 0.16, 'triangle', 0.14, 0.2) // G5
    playTone(1046.5, 0.36, 'sine', 0.16, 0.31) // C6
  },
}
