import { useState } from 'react'
import { t, type MessageKey } from '../i18n'
import { artistDisplayName } from '../lib/artistMappers'
import { artistOutlineLine, buildArtistSbaPoints } from '../lib/compareInsights'
import { requestOpenSeriesOutline } from '../lib/portfolioSections'
import type { OutlineLinkTarget } from '../lib/sbaOutlineLink'
import { useSbaOutlineLink } from '../lib/useSbaOutlineLink'
import type { Artist } from '../types'

const TARGETS: { id: OutlineLinkTarget; key: MessageKey }[] = [
  { id: 'themeArtists', key: 'ac.outline.target.theme' },
  { id: 'researchSubject', key: 'ac.outline.target.research' },
  { id: 'researchTry', key: 'ac.outline.target.try' },
  { id: 'makingLink', key: 'ac.outline.target.making' },
]

export function ArtistSbaPoints({ artist }: { artist: Artist }) {
  const { themes } = useSbaOutlineLink()
  const points = buildArtistSbaPoints(artist, themes)
  return (
    <section
      data-testid="artist-sba-points"
      aria-labelledby="artist-sba-points-title"
      className="rounded-2xl border border-[#0D9488]/40 bg-[#FFF9E9] p-3"
    >
      <h3 id="artist-sba-points-title" className="text-sm font-bold text-[#1E293B]">
        {t('ac.sbaPoints.heading')}
      </h3>
      <p className="mt-1 text-xs font-semibold text-[#0D9488]">{t('ac.sbaPoints.note')}</p>
      <ol className="mt-3 space-y-2">
        {points.map((point) => (
          <li key={point.id} className="rounded-xl bg-white px-3 py-2 text-sm text-[#1E293B]">
            <p className="text-xs font-semibold text-[#0D9488]">{point.title}</p>
            <p className="mt-1 leading-relaxed">{point.body}</p>
          </li>
        ))}
      </ol>
      <ArtistOutlineLink artists={[artist]} />
    </section>
  )
}

/** Append one reference line into the guest outline. Does not replace existing text. */
export function ArtistOutlineLink({ artists }: { artists: Artist[] }) {
  const { append } = useSbaOutlineLink()
  const [open, setOpen] = useState(false)
  const [artistId, setArtistId] = useState(artists.length === 1 ? artists[0].id : '')
  const [done, setDone] = useState(false)
  const chosen = artists.find((item) => item.id === artistId) ?? null

  function add(target: OutlineLinkTarget) {
    if (!chosen) return
    const name = artistDisplayName(chosen)
    append(target, artistOutlineLine(chosen), {
      id: chosen.id,
      name,
      query: chosen.medium?.trim() || chosen.themes[0] || name,
    })
    setDone(true)
    setOpen(false)
  }

  return (
    <div className="mt-3" data-testid="artist-outline-link">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setDone(false)
          setOpen((value) => !value)
        }}
        className="inline-flex min-h-11 items-center rounded-full bg-[#0D9488] px-3 py-2 text-xs font-semibold text-white"
      >
        {t('ac.outline.add')}
      </button>
      {open ? (
        <div className="mt-2 space-y-2 rounded-xl border border-[#E7D3A4] bg-white p-2">
          {artists.length > 1 ? (
            <div role="group" aria-label={t('ac.outline.pickArtist')} className="flex flex-wrap gap-1.5">
              <p className="w-full text-xs font-semibold text-[#1E293B]">{t('ac.outline.pickArtist')}</p>
              {artists.map((item) => {
                const name = artistDisplayName(item)
                const on = item.id === artistId
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setArtistId(item.id)}
                    className={
                      on
                        ? 'rounded-full bg-[#0D9488] px-3 py-1 text-xs font-semibold text-white'
                        : 'rounded-full border border-[#0D9488] bg-[#FFF9E9] px-3 py-1 text-xs font-semibold text-[#1E293B]'
                    }
                  >
                    {name}
                  </button>
                )
              })}
            </div>
          ) : null}
          {chosen ? (
            <div role="group" aria-label={t('ac.outline.pick')} className="flex flex-col gap-1.5">
              <p className="text-xs font-semibold text-[#1E293B]">{t('ac.outline.pick')}</p>
              {TARGETS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => add(item.id)}
                  className="rounded-xl border border-[#8ECFC9] bg-[#FFF9E9] px-3 py-2 text-left text-xs font-semibold text-[#1E293B]"
                >
                  {t(item.key)}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      {done ? (
        <p role="status" className="mt-2 text-xs font-semibold text-[#0D9488]">
          {t('ac.outline.added')}{' '}
          <button
            type="button"
            onClick={() => requestOpenSeriesOutline()}
            className="underline underline-offset-2"
          >
            {t('ac.outline.open')}
          </button>
        </p>
      ) : null}
    </div>
  )
}
