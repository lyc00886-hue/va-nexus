import { useCallback, useRef, useState, useSyncExternalStore } from 'react'
import {
  emptyOutline,
  loadSbaSeriesOutline,
  saveSbaSeriesOutline,
  SBA_SERIES_OUTLINE_EVENT,
  SBA_SERIES_OUTLINE_KEY,
  withChecklistToggle,
  withPieceStatus,
  withPieceText,
  withPieceType,
  withPortfolio,
  withRwbPrompt,
  type OutlinePieceStatus,
  type OutlinePieceType,
  type OutlineState,
  type PieceTextKey,
  type PortfolioKey,
  type RwbStepKey,
} from './sbaSeriesOutline.ts'
import type { SlotId } from './sbaArtworkSlots.ts'

const SERVER_OUTLINE = emptyOutline()
let outlineRaw: string | null | undefined
let outlineSnapshot: OutlineState = SERVER_OUTLINE

function readOutlineSnapshot(): OutlineState {
  if (typeof localStorage === 'undefined') return SERVER_OUTLINE
  let raw: string | null = null
  try {
    raw = localStorage.getItem(SBA_SERIES_OUTLINE_KEY)
  } catch {
    return SERVER_OUTLINE
  }
  if (raw === outlineRaw) return outlineSnapshot
  outlineRaw = raw
  outlineSnapshot = loadSbaSeriesOutline()
  return outlineSnapshot
}

function subscribeOutline(onChange: () => void) {
  const refresh = () => {
    outlineRaw = undefined
    onChange()
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key && event.key !== SBA_SERIES_OUTLINE_KEY) return
    refresh()
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(SBA_SERIES_OUTLINE_EVENT, refresh)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(SBA_SERIES_OUTLINE_EVENT, refresh)
  }
}

/** The outline already stored on this device. Same key the portfolio writes. */
export function useSbaSeriesOutlineSnapshot(): OutlineState {
  return useSyncExternalStore(subscribeOutline, readOutlineSnapshot, () => SERVER_OUTLINE)
}

export function useSbaSeriesOutline() {
  const [state, setState] = useState<OutlineState>(() => loadSbaSeriesOutline())
  const [saved, setSaved] = useState(false)
  const ref = useRef(state)

  const commit = useCallback((next: OutlineState) => {
    if (next === ref.current) return
    ref.current = next
    saveSbaSeriesOutline(next)
    setState(next)
    setSaved(false)
  }, [])

  const markSaved = useCallback(() => {
    setSaved(true)
  }, [])

  const flushSave = useCallback(() => {
    saveSbaSeriesOutline(ref.current)
    markSaved()
  }, [markSaved])

  const setPortfolio = useCallback(
    (key: PortfolioKey, value: string) => commit(withPortfolio(ref.current, key, value)),
    [commit],
  )
  const setPieceText = useCallback(
    (slot: SlotId, key: PieceTextKey, value: string) => commit(withPieceText(ref.current, slot, key, value)),
    [commit],
  )
  const setPieceType = useCallback(
    (slot: SlotId, type: OutlinePieceType) => commit(withPieceType(ref.current, slot, type)),
    [commit],
  )
  const setPieceStatus = useCallback(
    (slot: SlotId, status: OutlinePieceStatus) => commit(withPieceStatus(ref.current, slot, status)),
    [commit],
  )
  const setRwb = useCallback(
    (step: RwbStepKey, index: number, value: string) => commit(withRwbPrompt(ref.current, step, index, value)),
    [commit],
  )
  const toggleCheck = useCallback(
    (slot: SlotId, itemId: string) => commit(withChecklistToggle(ref.current, slot, itemId)),
    [commit],
  )
  const replace = useCallback((next: OutlineState) => commit(next), [commit])

  return {
    state,
    saved,
    setPortfolio,
    setPieceText,
    setPieceType,
    setPieceStatus,
    setRwb,
    toggleCheck,
    replace,
    flushSave,
    markSaved,
  }
}
