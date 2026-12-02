import { useState } from 'react'
import { issuedPackPublicPath } from '../../game/issuedPackImage'
import { issuedSlideUnits, type IssuedSlideCard, type IssuedSlideLocale } from '../../game/f2f6Slides'
import { useT } from '../../i18n'
import { BiKey } from './BilingualText'

function linesOf(card: IssuedSlideCard, locale: IssuedSlideLocale): string[] {
  return card[locale] ?? card['zh-Hant'] ?? []
}

/** Issued slide copy for the units on this map. Gamma originals stay closed. */
export function IssuedSlidesEntry({ unitIds, heading = true }: { unitIds: readonly string[]; heading?: boolean }) {
  const { locale } = useT()
  const units = issuedSlideUnits(unitIds)
  const [openId, setOpenId] = useState<string | null>(null)
  const slideLocale: IssuedSlideLocale = locale === 'en' || locale === 'zh-Hans' ? locale : 'zh-Hant'
  if (units.length === 0) return null
  const list = (
      <ol className={heading ? 'mt-3 space-y-2' : 'mt-3 space-y-2'} data-issued-slides={heading ? undefined : 'entry'}>
        {units.map((unit) => {
          const id = unit.id ?? ''
          const open = openId === id
          const titleCard = (unit.cards ?? []).find((card) => card.role === 'title')
          const title = linesOf(titleCard ?? {}, slideLocale)[0] ?? unit.title?.[slideLocale] ?? unit.title?.['zh-Hant'] ?? id
          return (
            <li key={id}>
              <button
                type="button"
                data-issued-slide-deck={id}
                aria-expanded={open}
                onClick={() => setOpenId(open ? null : id)}
                className="min-h-9 w-full rounded-2xl border border-[#0D9488] bg-[#FFF9E9] px-3 py-2 text-left text-sm font-semibold text-[#0D9488] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
              >
                {title}
              </button>
              {open ? (
                <ol className="mt-2 space-y-2">
                  {(unit.cards ?? []).map((card, index) => {
                    const image = issuedPackPublicPath(card.imageSlot)
                    return (
                      <li
                        key={card.n ?? index}
                        data-issued-slide-card={card.role ?? index}
                        className="rounded-2xl bg-[#FFF9E9] px-3 py-2 text-sm leading-relaxed text-slate-800"
                      >
                        {linesOf(card, slideLocale).map((line, lineIndex) => (
                          <p key={lineIndex}>{line}</p>
                        ))}
                        {image ? <img src={image} alt="" className="mt-2 max-h-48 w-full rounded-xl object-contain" /> : null}
                      </li>
                    )
                  })}
                </ol>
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
