/**
 * Form 1 slide copy.
 * File: src/content/f1-slides.json. One file holds zh-Hant, zh-Hans, and English.
 * Gamma originals stay where they are. This loader only reads the issued copy.
 */
import { contentJson } from '../i18n/content'

export const F1_SLIDE_UNIT_IDS = [
  'F1-U1-LOOK-RECORD',
  'F1-U2-ELEMENTS',
  'F1-U3-APPRECIATE',
  'F1-U4-WATERCOLOUR',
  'F1-U5-COLLAGE',
  'F1-U6-PAPER-SCULPTURE',
] as const

export type F1SlideLocale = 'zh-Hant' | 'zh-Hans' | 'en'

export type F1SlideCard = {
  n?: number
  role?: string
  imageSlot?: string
  'zh-Hant'?: string[]
  'zh-Hans'?: string[]
  en?: string[]
}

export type F1SlideUnit = {
  id?: string
  gammaId?: string
  title?: Partial<Record<F1SlideLocale, string>>
  cards?: F1SlideCard[]
}

export type F1SlidesFile = {
  doNotOverwriteGamma?: boolean
  gammaIds?: Record<string, string>
  units?: F1SlideUnit[]
}

/** Issued Form 1 slide decks. Six units, nine cards each. */
export function f1SlidesPack(): F1SlidesFile {
  const raw = contentJson<F1SlidesFile>('f1-slides')
  if (raw.doNotOverwriteGamma !== true) throw new Error('[f1-slides] gamma originals stay in place')
  const units = raw.units
  if (!Array.isArray(units) || units.length === 0) throw new Error('[f1-slides] missing units[]')
  const ids = units.map((unit) => unit.id ?? '').join(',')
  if (ids !== F1_SLIDE_UNIT_IDS.join(',')) {
    throw new Error(`[f1-slides] expected units ${F1_SLIDE_UNIT_IDS.join(', ')} but got ${ids}`)
  }
  for (const unit of units) {
    const id = unit.id ?? ''
    if (!Array.isArray(unit.cards) || unit.cards.length !== 9) {
      throw new Error(`[f1-slides] ${id} expected 9 cards`)
    }
    const gammaId = raw.gammaIds?.[id]
    if (!gammaId || unit.gammaId !== gammaId) throw new Error(`[f1-slides] ${id} gamma id mismatch`)
  }
  return raw
}
