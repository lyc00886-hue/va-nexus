import { Square, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useSenSupport } from '../../context/SenSupportContext'
import {
  gestureAttempted,
  gestureSessionOwns,
  readGestureAutoRead,
  releaseGestureKey,
  retainGestureKey,
  stopGestureAutoRead,
  subscribeGestureAutoRead,
} from '../../lib/gestureAutoRead'
import { planAutoRead, readAloudFace } from '../../lib/lessonStepReading'
import { useSpeech } from '../../lib/useSpeech'
import { t } from '../../i18n'

/** TTS button for lesson cards. `autoKey` change triggers auto read-aloud when `auto` is true. */
export function ReadAloudButton({
  text,
  auto = false,
  autoKey,
  small = false,
  tucked = false,
  pill = false,
}: {
  text: string
  auto?: boolean
  autoKey?: string
  small?: boolean
  /** Reading setting: 「閱讀設定 · 朗讀」, not a mid-card chip. */
  tucked?: boolean
  /** Pill beside the presentation choice. */
  pill?: boolean
}) {
  const tts = useSpeech()
  const { reportSignal } = useSenSupport()
  const gesture = useSyncExternalStore(subscribeGestureAutoRead, readGestureAutoRead, () => null)
  const gestureLive = Boolean(auto && gestureSessionOwns(autoKey) && gesture)
  const face = readAloudFace({ speaking: tts.speaking, gestureLive })
  const label = face === 'stop' ? t('tts.stop') : t('tts.read')
  const armed = useRef<string | undefined>(undefined)
  const stopped = useRef<string | undefined>(undefined)
  const tries = useRef(0)
  const [retry, setRetry] = useState(0)
  const { speak, supported, voicesReady, voiceCount } = tts
  const speakRef = useRef(speak)

  useEffect(() => {
    speakRef.current = speak
  })

  useEffect(() => {
    tries.current = 0
  }, [autoKey, voiceCount])

  useEffect(() => {
    if (!autoKey) return
    retainGestureKey(autoKey)
    return () => releaseGestureKey(autoKey)
  }, [autoKey])

  useEffect(() => {
    // The open click already spoke. A second speak here cancels it.
    if (autoKey && (gestureSessionOwns(autoKey) || gestureAttempted(autoKey))) {
      armed.current = autoKey
      return
    }
    const plan = planAutoRead({
      auto,
      autoKey,
      text,
      armedKey: armed.current,
      stoppedKey: stopped.current,
    })
    // Wait for the voice list. A start that never reaches onstart stays unarmed and can try again.
    if (!plan.start || !supported || !voicesReady || !plan.arm) return
    const arm = plan.arm
    if (stopped.current === arm) return
    let alive = true
    speakRef.current(text, {
      onstart: () => {
        armed.current = arm
      },
      onerror: () => {
        if (!alive || stopped.current === arm || armed.current === arm) return
        if (tries.current >= 8) return
        tries.current += 1
        window.setTimeout(() => setRetry((n) => n + 1), 80)
      },
    })
    const watchdog = window.setTimeout(() => {
      if (!alive || armed.current === arm || stopped.current === arm) return
      if (tries.current >= 8) return
      tries.current += 1
      setRetry((n) => n + 1)
    }, 450)
    return () => {
      alive = false
      window.clearTimeout(watchdog)
    }
  }, [auto, autoKey, text, supported, voicesReady, voiceCount, retry])

  if (!supported && !tucked && !pill) return null
  const tuckedLabel = `${t('settings.reading')} · ${label}`
  const cls = tucked
    ? 'inline-flex shrink-0 items-center text-sm font-bold text-[#0D9488]'
    : pill
      ? `inline-flex shrink-0 items-center whitespace-nowrap wrap-normal rounded-full border-[3px] border-[#0D9488] px-2 py-0.5 text-xs font-semibold ${
          face === 'stop' ? 'bg-[#0D9488] text-white' : 'bg-[#E8DCBE] text-[#1E2933]'
        }`
    : small
      ? 'inline-flex shrink-0 items-center gap-1 rounded-full border border-[#0D9488] bg-white px-3 py-1 text-sm font-semibold text-[#0D9488]'
      : 'inline-flex items-center gap-1.5 rounded-full border border-[#0D9488] bg-white px-3 py-1.5 text-xs font-semibold text-[#0D9488]'
  if (tucked || pill) {
    return (
      <button
        type="button"
        data-reading-settings=""
        data-auto-read={auto ? 'on' : 'off'}
        data-read-key={autoKey ?? ''}
        data-read-label={face}
        onClick={() => {
          if (!supported) return
          if (tts.speaking || gestureLive) {
            if (autoKey) stopped.current = autoKey
            stopGestureAutoRead(autoKey)
            tts.stop()
            return
          }
          reportSignal({ kind: 'tts' })
          speak(text)
        }}
        className={cls}
        aria-label={pill ? label : tuckedLabel}
      >
        {pill ? label : tuckedLabel}
      </button>
    )
  }
  return face === 'stop' ? (
    <button
      type="button"
      onClick={() => {
        if (autoKey) stopped.current = autoKey
        stopGestureAutoRead(autoKey)
        tts.stop()
      }}
      className={cls}
      aria-label={t('tts.stopAria')}
    >
      <Square className="h-3.5 w-3.5" aria-hidden /> {t('tts.stop')}
    </button>
  ) : (
    <button
      type="button"
      onClick={() => {
        reportSignal({ kind: 'tts' })
        speak(text)
      }}
      className={cls}
      aria-label={t('tts.read')}
    >
      <Volume2 className="h-3.5 w-3.5" aria-hidden /> {t('tts.read')}
    </button>
  )
}
