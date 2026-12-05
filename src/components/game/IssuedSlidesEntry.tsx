import { useState } from 'react'
import { issuedPackPublicPath } from '../../game/issuedPackImage'
import { issuedSlideUnits, type IssuedSlideCard, type IssuedSlideLocale } from '../../game/f2f6Slides'
import { useT } from '../../i18n'
import { useQuestMotionPlay } from '../../lib/useQuestForm'
import { BiKey } from './BilingualText'
import { SlideDeckStage, type DeckSlide } from './SlideDeckStage'

function linesOf(card: IssuedSlideCard, locale: IssuedSlideLocale): string[] {
  return card[locale] ?? card['zh-Hant'] ?? []
}

/** Issued slide copy for the units on this map. Gamma originals stay closed. */
export function IssuedSlidesEntry({ unitIds, heading = true }: { unitIds: readonly string[]; heading?: boolean }) {
  const { locale } = useT()
  const units = issuedSlideUnits(unitIds)
  const playSoft = useQuestMotionPlay()
  const [openId, setOpenId] = useState<string | null>(null)
  const [slideIdx, setSlideIdx] = useState(0)
  const [theatre, setTheatre] = useState(false)
  const slideLocale: IssuedSlideLocale = locale === 'en' || locale === 'zh-Hans' ? locale : 'zh-Hant'
  if (units.length === 0) return null
  const list = (
      <ol className={heading ? 'mt-3 space-y-2' : 'mt-3 space-y-2'} data-issued-slides={heading ? undefined : 'entry'}>
        {units.map((unit) => {
          const id = unit.id ?? ''
          const open = openId === id
          const titleCard = (unit.cards ?? []).find((card) => card.role === 'title')
          const title = linesOf(titleCard ?? {}, slideLocale)[0] ?? unit.title?.[slideLocale] ?? unit.title?.['zh-Hant'] ?? id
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
                data-issued-slide-deck={id}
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
                    {cards.map((card, index) => {
                      const image = issuedPackPublicPath(card.imageSlot)
                      return (
                        <li
                          key={card.n ?? index}
                          data-issued-slide-card={card.role ?? index}
                        >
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
                            {image ? <img src={image} alt="" className="mt-2 max-h-48 w-full rounded-xl object-contain" /> : null}
                          </button>
                        </li>
                      )
                    })}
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
    <section data-issued-slides="entry" className="rounded-3xl border-2 border-[#0D9488] bg-white px-4 py-3">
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
