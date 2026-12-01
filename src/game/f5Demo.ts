/**
 * Form 5 learning-map pack.
 * Files: src/content/f5-demo.json (zh-Hant), f5-demo.en.json, f5-demo.zh-Hans.json.
 * Same Learning Map shape as the Form 4 pack.
 */
import { contentJson } from '../i18n/content'
import { perLocale } from '../i18n'
import { fillAnswersOf, type ContentLesson } from './content'
import { lessonFromContent } from './curriculum'
import { issuedSlidesPack } from './f2f6Slides'
import { artistsFromLesson, coverFromUnit } from './f4Media'
import { issuedLessons } from './issuedPack'
import { overlayIssuedUnits } from './issuedYear'
import type { Unit } from './types'

export const F5_UNIT_IDS = [
  'F5-U1-ORIENT',
  'F5-U2-AESTHETIC',
  'F5-U3-HERITAGE',
  'F5-U4-SYMBOL',
  'F5-U5-ROLE',
  'F5-U6-CONTEMP',
  'F5-U7-PORTFOLIO',
] as const

export const F5_LESSON_COUNTS = [2, 2, 4, 2, 3, 4, 2] as const

type YearLessonSource = ContentLesson & {
  artistIds?: unknown
  artistMedia?: unknown
  coverImage?: unknown
  coverCredit?: unknown
}

type YearUnitSource = {
  id?: string
  title?: string
  intro?: string
  coverImage?: unknown
  coverCredit?: unknown
  lessons?: YearLessonSource[]
}

type YearFile = { units?: YearUnitSource[] }

function playableLessons(lessons: YearLessonSource[] | undefined): YearLessonSource[] {
  return (lessons ?? []).filter(
    (lesson): lesson is YearLessonSource =>
      Boolean(lesson) &&
      typeof lesson.id === 'string' &&
      lesson.id.length > 0 &&
      Array.isArray(lesson.cards) &&
      Array.isArray(lesson.quiz),
  )
}

export function unitsFromF5File(raw: YearFile | null | undefined): Unit[] {
  const units = raw?.units
  if (!Array.isArray(units) || units.length === 0) throw new Error('[f5-demo] missing units[]')
  const built = units.map((unit) => {
    const lessons = playableLessons(unit.lessons)
    const pool = fillAnswersOf(lessons)
    return {
      id: unit.id ?? '',
      title: unit.title ?? '',
      subtitle: unit.intro ?? '',
      ...coverFromUnit(unit),
      nodes: lessons.map((lesson) => {
        const node = lessonFromContent(lesson, pool)
        const artists = artistsFromLesson(lesson)
        return { ...node, demo: false, ...coverFromUnit(lesson), ...(artists ? { artists } : {}) }
      }),
    }
  })
  const ids = built.map((unit) => unit.id).join(',')
  if (ids !== F5_UNIT_IDS.join(',')) {
    throw new Error(`[f5-demo] expected units ${F5_UNIT_IDS.join(', ')} but got ${ids}`)
  }
  return built
}

const F5_IN_SCOPE_IDS = ['F5-U1-ORIENT'] as const

/** F.5 units for the active locale (memoised per locale). Unit 1 uses the issued pack. */
export const getF5Units = perLocale<Unit[]>((locale) => {
  issuedSlidesPack()
  const live = contentJson<YearFile>('f5-demo', locale)
  const issued = issuedLessons('f5-u1', locale)
  return unitsFromF5File({ ...live, units: overlayIssuedUnits(live.units, issued.units, F5_IN_SCOPE_IDS, 'f5-u1') })
})
