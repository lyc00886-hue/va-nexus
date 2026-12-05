import { useState } from 'react'
import { f1SlidesPack, type F1SlideLocale } from '../../game/f1Slides'
import { issuedPackPublicPath } from '../../game/issuedPackImage'
import { BiKey } from './BilingualText'
import { SlideDeckStage, type DeckSlide } from './SlideDeckStage'
import { useT } from '../../i18n'
import { useQuestMotionPlay } from '../../lib/useQuestForm'

function linesOf(card: { 'zh-Hant'?: string[]; 'zh-Hans'?: string[]; en?: string[] }, locale: F1SlideLocale): string[] {
  return card[locale] ?? card['zh-Hant'] ?? []
}

/** Issued Form 1 slide copy. Gamma originals stay closed. */
export function F1SlidesEntry({ heading = true }: { heading?: boolean } = {}) {
  const { locale } = useT()
  const pack = f1SlidesPack()
  const playSoft = useQuestMotionPlay()
  const [openId, setOpenId] = useState<string | null>(null)
  const [slideIdx, setSlideIdx] = useState(0)
  const [theatre, setTheatre] = useState(false)
  const slideLocale: F1SlideLocale = locale === 'en' || locale === 'zh-Hans' ? locale : 'zh-Hant'
  const list = (
      <ol className={heading ? 'mt-3 space-y-2' : 'space-y-2'} data-f1-slides={heading ? undefined : 'entry'}>
        {(pack.units ?? []).map((unit) => {
          const id = unit.id ?? ''
          const open = openId === id
          const title = unit.title?.[slideLocale] ?? unit.title?.['zh-Hant'] ?? id
          const cards = unit.cards ?? []
          const slides: DeckSlide[] = cards.map((card, index) => ({
            key: String(card.n ?? index),
            lines: linesOf(card, slideLocale),
            image: issuedPackPublicPath(card.imageSlot),
            title: card.role === 'title' || card.n === 1,
          }))
          return (
            <li key={id}>
              <button
                type="button"
                data-f1-slide-deck={id}
                aria-expanded={open}
                onClick={() => {
                  setOpenId(open ? null : id)
                  setSlideIdx(0)
                  setTheatre(false)
                }}
                className="min-h-9 w-full rounded-2xl border border-[#0D9488] bg-[#FFF9E9] px-3 py-2 text-left text-sm font-semibold text-[#0D9488] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
              >
                {title}
              </button>
              {open ? (
                <div className="mt-2 space-y-2">
                  <SlideDeckStage
                    deckId={id}
                    slides={slides}
                    index={slideIdx}
                    onIndex={setSlideIdx}
                    playSoft={playSoft}
                    theatre={theatre}
                    onTheatre={setTheatre}
                  />
                  <ol className="space-y-2">
                    {cards.map((card, index) => (
                      <li key={card.n ?? index} data-f1-slide-card={card.role ?? index}>
                        <button
                          type="button"
                          onClick={() => setSlideIdx(index)}
                          className={`w-full rounded-2xl px-3 py-2 text-left text-sm leading-relaxed text-slate-800 ${
                            index === slideIdx ? 'border-2 border-[#0D9488] bg-[#FFF9E9]' : 'bg-[#FFF9E9]'
                          }`}
                        >
                          {linesOf(card, slideLocale).map((line, lineIndex) => (
                            <p key={lineIndex}>{line}</p>
                          ))}
                        </button>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : null}
            </li>
          )
        })}
      </ol>
  )
  if (!heading) return list
  return (
    <section data-f1-slides="entry" className="rounded-3xl border-2 border-[#0D9488] bg-white px-4 py-3">
      <h2 className="text-base font-bold text-[#0D9488]">
        <BiKey name="lesson.slides.label" />
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">
        <BiKey name="lesson.slides.hint" />
      </p>
      {list}
    </section>
  )
}
