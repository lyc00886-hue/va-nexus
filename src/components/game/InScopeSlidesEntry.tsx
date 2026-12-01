import { useState } from 'react'
import { issuedSlidesPack } from '../../game/f2f6Slides'
import type { IssuedSlideCard, IssuedSlideUnit } from '../../game/issuedPack'
import { useT, type Locale } from '../../i18n'
import { BiKey } from './BilingualText'

function linesOf(card: IssuedSlideCard, locale: Locale): string[] {
  const picked = card[locale] ?? card['zh-Hant'] ?? []
  return picked.filter((line) => line.length > 0)
}

function titleOf(unit: IssuedSlideUnit, locale: Locale, id: string): string {
  return unit.title?.[locale] ?? unit.title?.['zh-Hant'] ?? id
}

/** Issued slide copy for one year. Gamma originals stay closed. */
export function InScopeSlidesEntry({ unitIds }: { unitIds: readonly string[] }) {
  const { locale } = useT()
  const pack = issuedSlidesPack()
  const [openId, setOpenId] = useState<string | null>(null)
  const wanted = new Set(unitIds)
  const units = (pack.units ?? []).filter((unit) => wanted.has(unit.id ?? ''))
  return (
    <section data-in-scope-slides="entry" className="rounded-3xl border-2 border-[#0D9488] bg-white px-4 py-3">
      <h2 className="text-base font-bold text-[#0D9488]">
        <BiKey name="lesson.slides.label" />
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">
        <BiKey name="lesson.slides.hint" />
      </p>
      <ol className="mt-3 space-y-2">
        {units.map((unit) => {
          const id = unit.id ?? ''
          const open = openId === id
          return (
            <li key={id}>
              <button
                type="button"
                data-in-scope-deck={id}
                aria-expanded={open}
                onClick={() => setOpenId(open ? null : id)}
                className="min-h-9 w-full rounded-2xl border border-[#0D9488] bg-[#FFF9E9] px-3 py-2 text-left text-sm font-semibold text-[#0D9488] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
              >
                {titleOf(unit, locale, id)}
              </button>
              {open ? (
                <ol className="mt-2 space-y-2">
                  {(unit.cards ?? []).map((card, index) => (
                    <li key={card.n ?? index} className="rounded-2xl bg-[#FFF9E9] px-3 py-2 text-sm leading-relaxed text-slate-800">
                      {linesOf(card, locale).map((line, lineIndex) => (
                        <p key={lineIndex}>{line}</p>
                      ))}
                    </li>
                  ))}
                </ol>
              ) : null}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
