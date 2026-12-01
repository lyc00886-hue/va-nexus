/**
 * Issued Form 2–6 slide copy.
 * File holds the eighteen decks. Gamma originals stay where they are.
 */
import slidesFile from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s6/slides/f2-f6-in-scope-slides.json'

/** id, gamma id, card count. Order is the issued file order. */
export const F2F6_SLIDE_UNITS = [
  ['F2-U1-PEN', '4wlzmrsallyafm2', 18],
  ['F2-U2-PRINTMAKING', 'jbr97fgchvbst5s', 17],
  ['F2-U3-INK', 'gvl83i77qud1ii3', 18],
  ['F2-U4-CLAY', 'wvwwjqy6dogfxzl', 18],
  ['F2-U5-THEME-STORY', '7wkb3rpyg5qrx78', 18],
  ['F2-U6-SHARED-PLACES', 'z5h58fkvy5045kv', 20],
  ['F3-U1-MIXED-MEDIA', 'ga8z00gmji3eke5', 18],
  ['F3-U2-HERITAGE-PATTERN', 'k4m4t2wdktoeb3o', 20],
  ['F3-U3-ASSEMBLAGE', 'olpujahwpmj170o', 18],
  ['F3-U4-PHOTO', 'eqm9vsoba14s6do', 18],
  ['F3-U5-THEME-DESIGN', '4feo2t80bpsvwxt', 18],
  ['F3-U6-PROCESS', 'kjjjpj97k8hnbl7', 16],
  ['F4-U1-ORIENT', 'y0zyx0s5vnqg7e1', 27],
  ['F4-U4-SELF-RESEARCH', '6iaqj4n8kaklv2k', 21],
  ['F4-U5-ART-HIST', '0etomidwz368oio', 27],
  ['F4-U6-THEME-SEEDS', '3rxbxcvnyiabyzy', 21],
  ['F5-U1-ORIENT', 'm05tee81s2clos4', 13],
  ['F6-U1-ORIENT', 'cuxfj8n3etbssxf', 13],
] as const

const HELD_GAMMA = new Set(['mxit4u0i3an20jq', 'il0yjfxm1yuw5gd'])

export type IssuedSlideLocale = 'zh-Hant' | 'zh-Hans' | 'en'

export type IssuedSlideCard = {
  n?: number
  role?: string
  imageSlot?: string
  imageCredit?: string
  'zh-Hant'?: string[]
  'zh-Hans'?: string[]
  en?: string[]
}

export type IssuedSlideUnit = {
  id?: string
  gammaId?: string
  doNotOverwriteGamma?: boolean
  title?: Partial<Record<IssuedSlideLocale, string>>
  cards?: IssuedSlideCard[]
}

export type IssuedSlidesFile = {
  doNotOverwriteGamma?: boolean
  units?: IssuedSlideUnit[]
}

/** Eighteen decks, 339 cards. Gamma originals stay closed. */
export function f2f6SlidesPack(): IssuedSlidesFile {
  const raw = slidesFile as IssuedSlidesFile
  if (raw.doNotOverwriteGamma !== true) throw new Error('[issued-slides] gamma originals stay in place')
  const units = raw.units
  if (!Array.isArray(units) || units.length !== F2F6_SLIDE_UNITS.length) {
    throw new Error(`[issued-slides] expected ${F2F6_SLIDE_UNITS.length} decks`)
  }
  let cards = 0
  units.forEach((unit, index) => {
    const [id, gammaId, count] = F2F6_SLIDE_UNITS[index]
    if (unit.id !== id) throw new Error(`[issued-slides] expected ${id} at ${index}`)
    if (!gammaId || unit.gammaId !== gammaId || HELD_GAMMA.has(unit.gammaId)) {
      throw new Error(`[issued-slides] ${id} gamma id stays on the original`)
    }
    if (unit.doNotOverwriteGamma !== true) throw new Error(`[issued-slides] ${id} gamma original stays in place`)
    if (!Array.isArray(unit.cards) || unit.cards.length !== count) {
      throw new Error(`[issued-slides] ${id} expected ${count} cards`)
    }
    const title = unit.cards.find((card) => card.role === 'title')
    const lines = title?.['zh-Hant']
    if (!lines || lines.length !== 3) throw new Error(`[issued-slides] ${id} title card is not three lines`)
    cards += unit.cards.length
  })
  if (cards !== 339) throw new Error(`[issued-slides] expected 339 cards but got ${cards}`)
  return raw
}

export function issuedSlideUnits(ids: readonly string[]): IssuedSlideUnit[] {
  const want = new Set(ids)
  return (f2f6SlidesPack().units ?? []).filter((unit) => Boolean(unit.id && want.has(unit.id)))
}
