/**
 * Form 4 learning-map pack.
 * Files: src/content/f4-demo.json (zh-Hant), f4-demo.en.json, f4-demo.zh-Hans.json.
 * Same Learning Map v3 shape as art-history: { units: [{ id, title, intro, lessons }] }.
 * Optional coverImage / coverCredit and per-lesson artistMedia are additive.
 * Each unit ships a local 自制 cover. A unit with no coverImage still renders without one.
 * Every Form 4 lesson tile ships a cover on that same path. The map overlays that
 * lesson's title for the active locale on the blank plate — not the short goal.
 * Art-history units use the same coverImage fields under map-covers/.
 * The map chrome and unit cards do not show a syllabus year.
 */
import { contentJson } from '../i18n/content'
import { getLocale, perLocale, t, type MessageKey } from '../i18n'
import { applyCommunityLessonCopy } from './communityCases'
import { fillAnswersOf, type ContentLesson } from './content'
import { lessonFromContent } from './curriculum'
import { issuedSlidesPack } from './f2f6Slides'
import { artistsFromLesson, coverFromUnit } from './f4Media'
import { issuedLessons } from './issuedPack'
import { overlayIssuedUnits } from './issuedYear'
import type { Unit } from './types'

export const F4_UNIT_IDS = [
  'F4-U1-ORIENT',
  'F4-U2-DRAW-DESIGN',
  'F4-U3-COMMUNITY',
  'F4-U4-SELF-RESEARCH',
  'F4-U5-ART-HIST',
  'F4-U6-THEME-SEEDS',
  'F4-U7-EXAM-STRUCT',
] as const

const F4_IN_SCOPE_IDS = ['F4-U1-ORIENT', 'F4-U4-SELF-RESEARCH', 'F4-U5-ART-HIST', 'F4-U6-THEME-SEEDS'] as const

type F4LessonSource = ContentLesson & {
  artistIds?: unknown
  artistMedia?: unknown
  coverImage?: unknown
  coverCredit?: unknown
  status?: string
}

type HoldFile = { lessons?: F4LessonSource[] }

type F4UnitSource = {
  id?: string
  title?: string
  intro?: string
  coverImage?: unknown
  coverCredit?: unknown
  lessons?: F4LessonSource[]
}

type F4File = { units?: F4UnitSource[] }

function playableLessons(lessons: F4LessonSource[] | undefined): F4LessonSource[] {
  return (lessons ?? []).filter(
    (lesson): lesson is F4LessonSource =>
      Boolean(lesson) &&
      typeof lesson.id === 'string' &&
      lesson.id.length > 0 &&
      Array.isArray(lesson.cards) &&
      Array.isArray(lesson.quiz),
  )
}

/**
 * Issued F4-U3-L3 / L4 rows are already-live stubs with no cards.
 * Keep the current official community-art lesson objects for those two ids.
 */
function mergeCommunityHold(raw: F4File, hold: HoldFile): F4File {
  const byId = new Map(
    (hold.lessons ?? [])
      .filter((lesson): lesson is F4LessonSource => typeof lesson?.id === 'string' && lesson.id.length > 0)
      .map((lesson) => [lesson.id, lesson]),
  )
  return {
    ...raw,
    units: (raw.units ?? []).map((unit) => ({
      ...unit,
      lessons: (unit.lessons ?? []).map((lesson) => {
        if (lesson.status !== 'already-live-official' || Array.isArray(lesson.cards)) return lesson
        const kept = byId.get(lesson.id ?? '')
        if (!kept) throw new Error(`[f4-demo] missing live community lesson ${lesson.id ?? ''}`)
        return kept
      }),
    })),
  }
}

/** Issued in-scope units plus the held community-art lessons. Unit 2 stays an empty pause. */
export function f4ContentPack(): F4File {
  const locale = getLocale()
  const live = contentJson<F4File>('f4-demo', locale)
  const issued = issuedLessons('f4-in-scope', locale)
  const units = overlayIssuedUnits(live.units, issued.units, F4_IN_SCOPE_IDS, 'f4-in-scope')
  return mergeCommunityHold({ ...live, units }, contentJson<HoldFile>('f4-u3-community-live', locale))
}

export function unitsFromF4File(raw: F4File | null | undefined): Unit[] {
  const units = raw?.units
  if (!Array.isArray(units) || units.length === 0) throw new Error('[f4-demo] missing units[]')
  const ids = units.map((unit) => unit.id ?? '').join(',')
  if (ids !== F4_UNIT_IDS.join(',')) {
    throw new Error(`[f4-demo] expected units ${F4_UNIT_IDS.join(', ')} but got ${ids}`)
  }
  return units.flatMap((unit) => {
    const lessons = playableLessons(unit.lessons)
    if (lessons.length === 0) return []
    const pool = fillAnswersOf(lessons)
    return [
      {
        id: unit.id ?? '',
        title: unit.title ?? '',
        subtitle: unit.intro ?? '',
        ...coverFromUnit(unit),
        nodes: lessons.map((lesson) => {
          const node = lessonFromContent(lesson, pool)
          const artists = artistsFromLesson(lesson)
          return applyCommunityLessonCopy(
            { ...node, demo: false, ...coverFromUnit(lesson), ...(artists ? { artists } : {}) },
            (key) => t(key as MessageKey),
          )
        }),
      },
    ]
  })
}

/** F.4 units for the active locale (memoised per locale). */
export const getF4Units = perLocale<Unit[]>(() => {
  issuedSlidesPack()
  return unitsFromF4File(f4ContentPack())
})
