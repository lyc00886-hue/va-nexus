import { useState } from 'react'
import { t } from '../i18n'
import { savedArtistWindow } from '../lib/savedArtistFold'

type ArtistRef = { id: string; name: string }

const OUTLINE_NAME =
  'rounded-full border border-[#0D9488] bg-white px-3 py-1 text-xs font-semibold text-[#0D9488]'
const LOOK_NAME =
  'ml-2 rounded-full border border-[#0D9488] bg-white px-2 py-0.5 text-xs font-semibold text-[#0D9488]'

/** Saved reference-artist names. They wrap. A fold control appears only after three names. */
export function SavedArtistPills({
  refs,
  variant,
  onOpen,
}: {
  refs: ArtistRef[]
  variant: 'outline' | 'look'
  onOpen: (id: string) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const fold = savedArtistWindow(refs.length, expanded)
  const names = refs.slice(0, fold.visible)
  const foldLabel = expanded
    ? t('ac.outline.savedArtistsCollapse')
    : t('ac.outline.savedArtistsExpandRest', { n: fold.hidden })
  const foldButton = fold.control ? (
    <button
      type="button"
      data-testid="saved-artists-fold"
      data-saved-fold={expanded ? 'open' : 'closed'}
      aria-expanded={expanded}
      onClick={() => setExpanded((value) => !value)}
      className={
        variant === 'outline'
          ? 'rounded-full border border-[#0D9488] bg-[#FFF9E9] px-3 py-1 text-xs font-semibold text-[#1E293B]'
          : 'ml-2 text-xs font-semibold text-[#0D9488] underline underline-offset-2'
      }
    >
      {foldLabel}
    </button>
  ) : null

  if (variant === 'look') {
    return (
      <>
        {names.map((ref) => (
          <button key={ref.id} type="button" onClick={() => onOpen(ref.id)} className={LOOK_NAME}>
            {ref.name}
          </button>
        ))}
        {foldButton}
      </>
    )
  }

  return (
    <ul className="mb-2 flex flex-wrap gap-1.5" data-testid="sba-outline-saved-artists">
      {names.map((ref) => (
        <li key={ref.id}>
          <button type="button" onClick={() => onOpen(ref.id)} className={OUTLINE_NAME}>
            {ref.name}
          </button>
        </li>
      ))}
      {foldButton ? <li>{foldButton}</li> : null}
    </ul>
  )
}
