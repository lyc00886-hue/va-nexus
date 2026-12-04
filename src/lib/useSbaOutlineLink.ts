import { useCallback } from 'react'
import {
  appendStoredArtistOutline,
  outlineSavedThemes,
  type OutlineLinkTarget,
} from './sbaOutlineLink.ts'
import { useSbaSeriesOutlineSnapshot } from './useSbaSeriesOutline.ts'

/** Read and append the guest series outline. No sign-in. */
export function useSbaOutlineLink() {
  const outline = useSbaSeriesOutlineSnapshot()
  const append = useCallback(
    (target: OutlineLinkTarget, line: string, ref: { id: string; name: string; query?: string }) => {
      appendStoredArtistOutline(target, line, ref)
    },
    [],
  )
  return { outline, themes: outlineSavedThemes(outline), append }
}
