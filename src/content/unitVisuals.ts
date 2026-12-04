/**
 * Confirmed illustrations for still-empty quest covers and path-side frames.
 * Files sit at the learning-map illustration root. Already-filled node covers
 * stay on their existing paths and are not listed here.
 * Keys are live unit ids. Form 4 skips U2, so these maps are never a sequential slot index.
 */

const ROOT = '/content/learning-map-illustrations'

function at(file: string): string {
  return `${ROOT}/${file}`
}

/** Quest-map unit covers that are still empty. */
export const EMPTY_QUEST_COVERS: Readonly<Record<string, string>> = {
  'F1-U1-LOOK-RECORD': at('cover-f1-u1.png'),
  'F1-U2-ELEMENTS': at('cover-f1-u2.png'),
  'F1-U3-APPRECIATE': at('cover-f1-u3.png'),
  'F1-U4-WATERCOLOUR': at('cover-f1-u4.png'),
  'F1-U5-COLLAGE': at('cover-f1-u5.png'),
  'F1-U6-PAPER-SCULPTURE': at('cover-f1-u6.png'),
  'F4-U3-COMMUNITY': at('cover-f4-u3.png'),
  'F4-U7-EXAM-STRUCT': at('cover-f4-u7.png'),
  'F5-U2-AESTHETIC': at('cover-f5-u2.png'),
  'F5-U3-HERITAGE': at('cover-f5-u3.png'),
  'F5-U4-SYMBOL': at('cover-f5-u4.png'),
  'F5-U5-ROLE': at('cover-f5-u5.png'),
  'F5-U6-CONTEMP': at('cover-f5-u6.png'),
  'F5-U7-PORTFOLIO': at('cover-f5-u7.png'),
  'F6-U2-MINGQING': at('cover-f6-u2.png'),
  'F6-U3-DAILY': at('cover-f6-u3.png'),
  'F6-U4-LITERATI': at('cover-f6-u4.png'),
  'F6-U5-ROLE': at('cover-f6-u5.png'),
  'F6-U6-PORTFOLIO': at('cover-f6-u6.png'),
}

/**
 * Path-side decorative frames, including units that already have a node cover.
 * Form 4 has no live U2, so there is no frame for F4-U2-DRAW-DESIGN.
 */
export const PATH_SIDE_FRAMES: Readonly<Record<string, string>> = {
  'F1-U1-LOOK-RECORD': at('frame-f1-u1.png'),
  'F1-U2-ELEMENTS': at('frame-f1-u2.png'),
  'F1-U3-APPRECIATE': at('frame-f1-u3.png'),
  'F1-U4-WATERCOLOUR': at('frame-f1-u4.png'),
  'F1-U5-COLLAGE': at('frame-f1-u5.png'),
  'F1-U6-PAPER-SCULPTURE': at('frame-f1-u6.png'),
  'F2-U1-PEN': at('frame-f2-u1.png'),
  'F2-U2-PRINTMAKING': at('frame-f2-u2.png'),
  'F2-U3-INK': at('frame-f2-u3.png'),
  'F2-U4-CLAY': at('frame-f2-u4.png'),
  'F2-U5-THEME-STORY': at('frame-f2-u5.png'),
  'F2-U6-SHARED-PLACES': at('frame-f2-u6.png'),
  'F3-U1-MIXED-MEDIA': at('frame-f3-u1.png'),
  'F3-U2-HERITAGE-PATTERN': at('frame-f3-u2.png'),
  'F3-U3-ASSEMBLAGE': at('frame-f3-u3.png'),
  'F3-U4-PHOTO': at('frame-f3-u4.png'),
  'F3-U5-THEME-DESIGN': at('frame-f3-u5.png'),
  'F3-U6-PROCESS': at('frame-f3-u6.png'),
  'F4-U1-ORIENT': at('frame-f4-u1.png'),
  'F4-U3-COMMUNITY': at('frame-f4-u3.png'),
  'F4-U4-SELF-RESEARCH': at('frame-f4-u4.png'),
  'F4-U5-ART-HIST': at('frame-f4-u5.png'),
  'F4-U6-THEME-SEEDS': at('frame-f4-u6.png'),
  'F4-U7-EXAM-STRUCT': at('frame-f4-u7.png'),
  'F5-U1-ORIENT': at('frame-f5-u1.png'),
  'F5-U2-AESTHETIC': at('frame-f5-u2.png'),
  'F5-U3-HERITAGE': at('frame-f5-u3.png'),
  'F5-U4-SYMBOL': at('frame-f5-u4.png'),
  'F5-U5-ROLE': at('frame-f5-u5.png'),
  'F5-U6-CONTEMP': at('frame-f5-u6.png'),
  'F5-U7-PORTFOLIO': at('frame-f5-u7.png'),
  'F6-U1-ORIENT': at('frame-f6-u1.png'),
  'F6-U2-MINGQING': at('frame-f6-u2.png'),
  'F6-U3-DAILY': at('frame-f6-u3.png'),
  'F6-U4-LITERATI': at('frame-f6-u4.png'),
  'F6-U5-ROLE': at('frame-f6-u5.png'),
  'F6-U6-PORTFOLIO': at('frame-f6-u6.png'),
}

const CLASSIC_LIST = new Set<string>([
  'F1-U1-LOOK-RECORD',
  'F1-U2-ELEMENTS',
  'F1-U3-APPRECIATE',
  'F1-U4-WATERCOLOUR',
  'F1-U5-COLLAGE',
  'F1-U6-PAPER-SCULPTURE',
])

export function emptyQuestCover(unitId: string): string | undefined {
  return EMPTY_QUEST_COVERS[unitId]
}

export function pathSideFrame(unitId: string): string | undefined {
  return PATH_SIDE_FRAMES[unitId]
}

/** Classic-map list thumbnails. Only the six Form 1 foundation rows, reusing the quest covers. */
export function classicListCover(unitId: string): string | undefined {
  if (!CLASSIC_LIST.has(unitId)) return undefined
  return EMPTY_QUEST_COVERS[unitId]
}
