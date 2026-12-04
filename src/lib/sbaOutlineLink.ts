import {
  loadSbaSeriesOutline,
  rwbPromptKey,
  saveSbaSeriesOutline,
  withRwbPrompt,
  type OutlineState,
  type RwbStepKey,
} from './sbaSeriesOutline.ts'

/** Fields the student can append into. Indexes follow the live outline prompts. */
export const OUTLINE_LINK_TARGETS = {
  themeArtists: { step: 'theme', index: 4 },
  researchSubject: { step: 'research', index: 0 },
  researchTry: { step: 'research', index: 3 },
  makingLink: { step: 'making', index: 2 },
} as const

export type OutlineLinkTarget = keyof typeof OUTLINE_LINK_TARGETS

export function outlineSavedThemes(state: OutlineState): string[] {
  return [state.portfolio.themeTitle, state.portfolio.keywords, state.rwb['theme:0'] ?? '']
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 3)
}

export function appendArtistOutlineLine(
  state: OutlineState,
  target: OutlineLinkTarget,
  line: string,
  ref: { id: string; name: string; query?: string },
): OutlineState {
  const trimmed = line.trim()
  if (!trimmed) return state
  const { step, index } = OUTLINE_LINK_TARGETS[target]
  const key = rwbPromptKey(step, index)
  const prev = state.rwb[key] ?? ''
  const nextText = prev.trim() ? `${prev.replace(/\s+$/u, '')}\n${trimmed}` : trimmed
  let next = withRwbPrompt(state, step as RwbStepKey, index, nextText)
  const id = ref.id.trim()
  const name = ref.name.trim()
  if (!id || !name) return next
  if (next.artistRefs.some((item) => item.id === id)) return next
  const query = (ref.query ?? '').trim().slice(0, 80)
  return {
    ...next,
    artistRefs: [...next.artistRefs, { id, name, query }].slice(0, 40),
  }
}

export function similarLibraryQuery(state: OutlineState): string {
  const linked = state.artistRefs.find((item) => item.query.trim())
  if (linked) return linked.query.trim()
  return outlineSavedThemes(state)[0] ?? ''
}

type OutlineStorage = Pick<Storage, 'getItem' | 'setItem'>

/** Append one line into the guest outline already stored on this device. */
export function appendStoredArtistOutline(
  target: OutlineLinkTarget,
  line: string,
  ref: { id: string; name: string; query?: string },
  storage?: OutlineStorage,
): OutlineState {
  const current = storage ? loadSbaSeriesOutline(storage) : loadSbaSeriesOutline()
  const next = appendArtistOutlineLine(current, target, line, ref)
  if (storage) saveSbaSeriesOutline(next, storage)
  else saveSbaSeriesOutline(next)
  return next
}
