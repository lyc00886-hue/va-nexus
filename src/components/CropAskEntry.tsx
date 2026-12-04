import { contentJson } from '../i18n/content'
import { useT } from '../i18n'
import { cropAskGradeLabel, cropAskOutlineFollowable, cropAskOutlineFromState, type CropAskGrade } from '../lib/cropAsk'
import { requestOpenArtist, requestOpenLibraryQuery } from '../lib/openTab'
import { similarLibraryQuery } from '../lib/sbaOutlineLink'
import { sbaAdviceFromOutline } from '../lib/sbaAdvice'
import type { SlotId } from '../lib/sbaArtworkSlots'
import { useSbaSeriesOutlineSnapshot } from '../lib/useSbaSeriesOutline'
import { CropAskWork } from './CropAskWork'

const CHIP = 'rounded-full border border-[#0D9488] px-2 py-0.5 text-xs font-semibold text-[#0D9488]'

function pieceShortNames(): Partial<Record<SlotId, string>> {
  const copy = contentJson<{ labels?: { pieceShort?: Record<string, string> } }>('sba-series-outline')
  const shorts = copy.labels?.pieceShort ?? {}
  return {
    1: shorts['1'],
    2: shorts['2'],
    3: shorts['3'],
    4: shorts['4'],
  }
}

/** Advice from the saved series outline. Empty outlines stay on the empty sentence. */
function CropAskSbaAdvice() {
  const { t } = useT()
  const advice = sbaAdviceFromOutline(useSbaSeriesOutlineSnapshot(), pieceShortNames())
  return (
    <section
      data-testid="cropask-sba-advice"
      data-sba-advice={advice.kind}
      className="mt-4 rounded-2xl border border-[#0D9488]/40 bg-[#FFF9E9] p-3"
    >
      <h3 className="text-sm font-bold text-[#0D9488]">{t('cropask.sbaAdvice.title')}</h3>
      {advice.kind === 'empty' ? (
        <p className="mt-2 text-sm leading-relaxed text-slate-800">{t('cropask.sbaAdvice.empty')}</p>
      ) : (
        <>
          <p className="mt-2 text-sm leading-relaxed text-slate-800">{t('cropask.sbaAdvice.lead')}</p>
          {advice.themeTitle ? (
            <p className="mt-2 text-sm font-semibold text-slate-900">{t('cropask.sbaAdvice.theme', { themeTitle: advice.themeTitle })}</p>
          ) : null}
          {advice.pieces.map((piece) => (
            <p key={piece.slot} className="mt-2 text-sm leading-relaxed text-slate-800">
              {t('cropask.sbaAdvice.apply', { piece: piece.shortName })}
            </p>
          ))}
        </>
      )}
      <p data-testid="cropask-sba-advice-disclaimer" className="mt-2 text-sm font-semibold leading-relaxed text-[#0D9488]">
        {t('cropask.sbaAdvice.disclaimer')}
      </p>
    </section>
  )
}

/** Opened Look closely tool. The research pair is the only student entry. */
export function CropAskEntry({
  grade,
  unit,
  onClose,
  onOpenWriting,
}: {
  grade: CropAskGrade
  unit: { id: string; title: string }
  onClose?: () => void
  onOpenWriting?: () => void
}) {
  const { t } = useT()
  const outline = useSbaSeriesOutlineSnapshot()
  const followable = cropAskOutlineFollowable(cropAskOutlineFromState(outline))
  const advice = sbaAdviceFromOutline(outline, pieceShortNames())
  const themeTitle = advice.kind === 'ready' ? advice.themeTitle : ''
  return (
    <section
      data-crop-ask-entry
      data-crop-ask-unit={unit.id}
      data-crop-ask-outline={followable ? 'ready' : 'empty'}
      data-soft-motion="off"
      className="mt-4 rounded-3xl border-2 border-[#0D9488] bg-white p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="text-xl font-bold text-[#0D9488]">{t('cropask.title')}</h2>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#0D9488] px-3 py-1 text-sm font-semibold text-[#0D9488]"
          >
            {t('cropask.close')}
          </button>
        ) : null}
      </div>
      <p className="mt-2 text-sm leading-relaxed text-slate-700">{t('cropask.intro')}</p>
      {followable ? (
        <div data-testid="cropask-outline-context" className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-800">
          <span className={CHIP}>{t('portfolio.section.outline')}</span>
          {themeTitle ? <span className="font-semibold">{t('cropask.sbaAdvice.theme', { themeTitle })}</span> : null}
          <span>{t('cropask.entry.fromOutline')}</span>
        </div>
      ) : (
        <p data-testid="cropask-outline-context" className="mt-3 text-sm leading-relaxed text-slate-800">
          {t('cropask.sbaAdvice.empty')}
        </p>
      )}
      <div data-testid="cropask-library-link" className="mt-3 space-y-2 rounded-2xl border border-[#0D9488]/40 bg-[#FFF9E9] p-3">
        <button
          type="button"
          onClick={() => requestOpenLibraryQuery('')}
          className="text-sm font-semibold text-[#0D9488] underline underline-offset-2"
        >
          {t('ac.outline.goLibrary')}
        </button>
        {followable || outline.artistRefs.length > 0 ? (
          <>
            {outline.artistRefs.length > 0 ? (
              <p className="text-sm text-[#1E293B]">
                <span className="font-semibold">{t('ac.outline.savedArtists')}</span>
                {outline.artistRefs.map((ref) => (
                  <button
                    key={ref.id}
                    type="button"
                    onClick={() => requestOpenArtist(ref.id)}
                    className="ml-2 rounded-full border border-[#0D9488] bg-white px-2 py-0.5 text-xs font-semibold text-[#0D9488]"
                  >
                    {ref.name}
                  </button>
                ))}
              </p>
            ) : null}
            <button
              type="button"
              onClick={() => requestOpenLibraryQuery(similarLibraryQuery(outline))}
              className="block text-sm font-semibold text-[#0D9488] underline underline-offset-2"
            >
              {t('ac.outline.findSimilar')}
            </button>
          </>
        ) : null}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-700">
        <span className={CHIP}>{t('cropask.gradeLabel')}</span>
        <span className="rounded-full bg-[#0D9488] px-2 py-0.5 text-xs font-semibold text-white">{t(cropAskGradeLabel(grade))}</span>
      </div>
      <CropAskSbaAdvice />
      <CropAskWork grade={grade} unit={unit} onOpenWriting={onOpenWriting} />
    </section>
  )
}
