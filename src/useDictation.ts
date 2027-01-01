import { useEffect, useRef, useState } from 'react'
type Speech = {
  start: () => void
  stop: () => void
  onend: () => void
  onerror: () => void
  onresult: (e: { results: { transcript: string }[][] }) => void
}
export function useDictation(append: (s: string) => void, notify: (s: string) => void) {
  const receive = useRef(append)
  receive.current = append
  const mic = useRef<Speech | null>(null),
    [listening, setListening] = useState(false)
  useEffect(
    () => () => {
      if (mic.current) {
        mic.current.onresult = () => {}
        mic.current.onerror = mic.current.onend = () => {}
        mic.current.stop()
      }
    },
    [],
  )
  function record() {
    if (listening) {
      mic.current?.stop()
      return
    }
    const w = window as Window & {
      SpeechRecognition?: new () => Speech
      webkitSpeechRecognition?: new () => Speech
    }
    const Recognition = w.SpeechRecognition ?? w.webkitSpeechRecognition
    if (!Recognition) {
      notify('Voice input is unavailable in this browser. Type a thought instead.')
      return
    }
    const speech = new Recognition()
    mic.current = speech
    speech.onresult = (e) => receive.current(e.results[0][0].transcript)
    speech.onerror = () => notify('Voice input failed. Check microphone permission or type a thought.')
    speech.onend = () => setListening(false)
    try {
      speech.start()
    } catch {
      notify('Could not start voice capture.')
      return
    }
    setListening(true)
  }
  return { record, listening }
}
