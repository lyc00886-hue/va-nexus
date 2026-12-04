import { t, useT } from '../../i18n'
import type { PresentationMode } from '../../lib/lessonPresentation'
import { ReadAloudButton } from './ReadAloudButton'

const PILL =
  'inline-flex shrink-0 items-center whitespace-nowrap wrap-normal rounded-full border-[3px] border-[#0D9488] px-2 py-0.5 text-xs font-semibold'
const PILL_ON = 'bg-[#0D9488] text-white'
const PILL_OFF = 'bg-[#E8DCBE] text-[#1E2933]'

/** 閱讀設定 on the lesson card: standard or easier-reading, with 朗讀 kept beside them. */
export function PresentationBar({
  mode,
  onMode,
  readText,
  auto = false,
  autoKey,
}: {
  mode: PresentationMode
  onMode: (mode: PresentationMode) => void
  readText: string
  auto?: boolean
  autoKey?: string
}) {
  const { bilingual, locale, setLangMode } = useT()
  return (
    <div className="px-0 pt-2 pb-1">
      <p className="text-xs font-bold whitespace-nowrap wrap-normal text-[#0D9488]">
        {t('settings.reading')} · {t('present.choose')}
      </p>
      <div className="mt-1 flex flex-nowrap items-center gap-1.5 overflow-x-auto" role="group" aria-label={t('present.choose')}>
        <button
          type="button"
          aria-pressed={mode === 'standard'}
          onClick={() => onMode('standard')}
          className={`${PILL} ${mode === 'standard' ? PILL_ON : PILL_OFF}`}
        >
          {t('present.standard')}
        </button>
        <button
          type="button"
          aria-pressed={mode === 'easy'}
          onClick={() => onMode('easy')}
          className={`${PILL} ${mode === 'easy' ? PILL_ON : PILL_OFF}`}
        >
          {t('present.easy')}
        </button>
        <ReadAloudButton text={readText} auto={auto} autoKey={autoKey} pill />
        <button
          type="button"
          aria-pressed={bilingual}
          onClick={() => setLangMode(bilingual ? locale : 'bilingual')}
          className={`${PILL} ${bilingual ? PILL_ON : PILL_OFF}`}
        >
          {t('lang.mode.bilingual')}
        </button>
      </div>
    </div>
  )
}
