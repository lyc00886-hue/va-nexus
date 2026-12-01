/**
 * Issued Form 2–6 slide copy.
 * File: src/content/issued/.../slides/f2-f6-in-scope-slides.json.
 * Gamma originals stay where they are. This loader only reads the issued copy.
 */
import { issuedSlidesFile, type IssuedSlidesFile } from './issuedPack'

export const ISSUED_SLIDE_UNIT_IDS = [
  'F2-U1-PEN',
  'F2-U2-PRINTMAKING',
  'F2-U3-INK',
  'F2-U4-CLAY',
  'F2-U5-THEME-STORY',
  'F2-U6-SHARED-PLACES',
  'F3-U1-MIXED-MEDIA',
  'F3-U2-HERITAGE-PATTERN',
  'F3-U3-ASSEMBLAGE',
  'F3-U4-PHOTO',
  'F3-U5-THEME-DESIGN',
  'F3-U6-PROCESS',
  'F4-U1-ORIENT',
  'F4-U4-SELF-RESEARCH',
  'F4-U5-ART-HIST',
  'F4-U6-THEME-SEEDS',
  'F5-U1-ORIENT',
  'F6-U1-ORIENT',
] as const

export const F2_SLIDE_IDS = ISSUED_SLIDE_UNIT_IDS.slice(0, 6)
export const F3_SLIDE_IDS = ISSUED_SLIDE_UNIT_IDS.slice(6, 12)
export const F4_IN_SCOPE_SLIDE_IDS = ISSUED_SLIDE_UNIT_IDS.slice(12, 16)
export const F5_SLIDE_IDS = ISSUED_SLIDE_UNIT_IDS.slice(16, 17)
export const F6_SLIDE_IDS = ISSUED_SLIDE_UNIT_IDS.slice(17, 18)

const HELD_GAMMA = new Set(['il0yjfxm1yuw5gd', 'mxit4u0i3an20jq'])

let checked: IssuedSlidesFile | null = null

/** Eighteen issued decks, 339 cards. Gamma originals stay closed. */
export function issuedSlidesPack(): IssuedSlidesFile {
  if (checked) return checked
  const raw = issuedSlidesFile()
  if (raw.doNotOverwriteGamma !== true) throw new Error('[f2-f6-slides] gamma originals stay in place')
  const units = raw.units
  if (!Array.isArray(units) || units.length === 0) throw new Error('[f2-f6-slides] missing units[]')
  const ids = units.map((unit) => unit.id ?? '').join(',')
  if (ids !== ISSUED_SLIDE_UNIT_IDS.join(',')) {
    throw new Error(`[f2-f6-slides] expected units ${ISSUED_SLIDE_UNIT_IDS.join(', ')} but got ${ids}`)
  }
  let cards = 0
  for (const unit of units) {
    const id = unit.id ?? ''
    if (unit.doNotOverwriteGamma !== true) throw new Error(`[f2-f6-slides] ${id} gamma original stays in place`)
    const gammaId = unit.gammaId ?? ''
    if (!gammaId || HELD_GAMMA.has(gammaId)) throw new Error(`[f2-f6-slides] ${id} gamma id stays closed`)
    if (!Array.isArray(unit.cards) || unit.cards.length === 0) throw new Error(`[f2-f6-slides] ${id} missing cards`)
    cards += unit.cards.length
  }
  if (cards !== 339) throw new Error(`[f2-f6-slides] expected 339 cards but got ${cards}`)
  checked = raw
  return raw
}
