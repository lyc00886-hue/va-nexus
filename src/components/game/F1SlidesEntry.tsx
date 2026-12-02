import { useState } from 'react'
import { f1SlidesPack, type F1SlideLocale } from '../../game/f1Slides'
import { BiKey } from './BilingualText'
import { useT } from '../../i18n'

function linesOf(card: { 'zh-Hant'?: string[]; 'zh-Hans'?: string[]; en?: string[] }, locale: F1SlideLocale): string[] {
  return card[locale] ?? card['zh-Hant'] ?? []
}

/** Issued Form 1 slide copy. Gamma originals stay closed. */
export function F1SlidesEntry({ heading = true }: { heading?: boolean } = {}) {
  const { locale } = useT()
  const pack = f1SlidesPack()
  const [openId, setOpenId] = useState<string | null>(null)
  const slideLocale: F1SlideLocale = locale === 'en' || locale === 'zh-Hans' ? locale : 'zh-Hant'
  const list = (
      <ol className={heading ? 'mt-3 space-y-2' : 'space-y-2'} data-f1-slides={heading ? undefined : 'entry'}>
        {(pack.units ?? []).map((unit) => {
          const id = unit.id ?? ''
          const open = openId === id
          const title = unit.title?.[slideLocale] ?? unit.title?.['zh-Hant'] ?? id
          return (
            <li key={id}>
              <button
                type="button"
                data-f1-slide-deck={id}
                aria-expanded={open}
                onClick={() => setOpenId(open ? null : id)}
                className="min-h-9 w-full rounded-2xl border border-[#0D9488] bg-[#FFF9E9] px-3 py-2 text-left text-sm font-semibold text-[#0D9488] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
              >
                {title}
              </button>
              {open ? (
                <ol className="mt-2 space-y-2">
                  {(unit.cards ?? []).map((card, index) => (
                    <li key={card.n ?? index} className="rounded-2xl bg-[#FFF9E9] px-3 py-2 text-sm leading-relaxed text-slate-800">
                      {linesOf(card, slideLocale).map((line, lineIndex) => (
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
