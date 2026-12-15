import { useCallback, useEffect, useState } from 'react'
import { TTSAccent, TTSSpeed } from '../types'

function pickVoice(accent: TTSAccent): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return null

  const normalized = accent.toLowerCase()
  // Prefer natural/Google/Microsoft voices matching the exact locale
  const exactMatches = voices.filter((v) => v.lang.toLowerCase().replace('_', '-') === normalized)
  const preferredExact =
    exactMatches.find((v) => /natural|google|samantha|daniel|aria|jenny|libby/i.test(v.name)) ||
    exactMatches[0]
  if (preferredExact) return preferredExact

  const prefix = normalized.split('-')[0]
  return voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) || null
}

export function useSpeech(accent: TTSAccent, speed: TTSSpeed) {
  const [speakingId, setSpeakingId] = useState<string | null>(null)
  const [supported] = useState<boolean>(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window
  )

  useEffect(() => {
    if (!supported) return
    // Trigger initial voice loading in Chromium/Edge
    window.speechSynthesis.getVoices()
    const handleVoices = () => {
      window.speechSynthesis.getVoices()
    }
    window.speechSynthesis.addEventListener?.('voiceschanged', handleVoices)
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', handleVoices)
      window.speechSynthesis.cancel()
    }
  }, [supported])

  const speak = useCallback(
    (text: string, id?: string) => {
      if (!supported) return
      window.speechSynthesis.cancel()

      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = accent
      utterance.rate = speed
      const voice = pickVoice(accent)
      if (voice) {
        utterance.voice = voice
      }

      const activeKey = id || text
      utterance.onstart = () => setSpeakingId(activeKey)
      utterance.onend = () => setSpeakingId((cur) => (cur === activeKey ? null : cur))
      utterance.onerror = () => setSpeakingId((cur) => (cur === activeKey ? null : cur))

      setSpeakingId(activeKey)
      window.speechSynthesis.speak(utterance)
    },
    [accent, speed, supported]
  )

  const stop = useCallback(() => {
    if (!supported) return
    window.speechSynthesis.cancel()
    setSpeakingId(null)
  }, [supported])

  return { speak, stop, speakingId, supported }
}
