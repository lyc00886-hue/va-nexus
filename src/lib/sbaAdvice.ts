/**
 * Thin Look closely advice from the series outline already stored on this device.
 * Quotes saved theme, piece, medium, theme-link, progress, and planned-arc fields.
 * An empty outline does not invent a second curriculum.
 */

import { SLOT_IDS, type SlotId } from './sbaArtworkSlots.ts'
import { emptyOutline, type OutlineState } from './sbaSeriesOutline.ts'

export type SbaAdvicePiece = {
  slot: SlotId
  shortName: string
}

export type SbaAdviceModel =
  | { kind: 'empty' }
  | { kind: 'ready'; themeTitle: string; pieces: SbaAdvicePiece[] }

function filled(value: string | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0
}

function savedPlannedArc(state: OutlineState, slot: SlotId): string {
  const value = state.portfolio[`arc${slot}`]
  return typeof value === 'string' ? value.trim() : ''
}

function pieceFollowable(state: OutlineState, slot: SlotId): boolean {
  const piece = state.pieces[slot]
  if (!piece) return false
  if (piece.status !== 'notStarted') return true
  return (
    filled(piece.workingTitle) ||
    filled(piece.media) ||
    filled(piece.linkToTheme) ||
    filled(piece.progressionFromPrev) ||
    filled(savedPlannedArc(state, slot))
  )
}

function themeFollowable(state: OutlineState): boolean {
  const portfolio = state.portfolio
  return filled(portfolio.themeTitle) || filled(portfolio.themeWhy) || filled(portfolio.keywords)
}

/**
 * Followable fields are the saved theme, pieces 1–4, medium, theme link, progress, and planned arcs.
 * Anything else in the outline, including a blank file, stays on the empty sentence.
 */
export function sbaAdviceFromOutline(
  state: OutlineState | null | undefined,
  pieceShort: Partial<Record<SlotId, string>> = {},
): SbaAdviceModel {
  const outline = state ?? emptyOutline()
  const pieces: SbaAdvicePiece[] = []
  for (const slot of SLOT_IDS) {
    if (!pieceFollowable(outline, slot)) continue
    const named = pieceShort[slot]?.trim() ?? ''
    const working = outline.pieces[slot].workingTitle.trim()
    const arc = savedPlannedArc(outline, slot)
    const shortName = !working && arc ? (named ? `${named}：${arc}` : arc) : named
    if (!shortName) continue
    pieces.push({ slot, shortName })
  }
  if (!themeFollowable(outline) && pieces.length === 0) return { kind: 'empty' }
  return {
    kind: 'ready',
    themeTitle: filled(outline.portfolio.themeTitle) ? outline.portfolio.themeTitle.trim() : '',
    pieces,
  }
}
