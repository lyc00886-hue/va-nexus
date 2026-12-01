/**
 * Form 1 learning-map pack.
 * Files: src/content/f1.json (zh-Hant), f1.en.json, f1.zh-Hans.json.
 * Question bank: src/content/map-questions/f1-quizzes.zh-Hant.json and its locale twins.
 * Slide copy: src/content/f1-slides.json, read by f1SlidesPack.
 * Same Learning Map shape as the Form 5 and Form 6 packs.
 * Year buttons stay Form 4, Form 5, and Form 6.
 */
import { contentJson } from '../i18n/content'
import { perLocale } from '../i18n'
import { fillAnswersOf, type ContentLesson } from './content'
import { lessonFromContent } from './curriculum'
import { f1SlidesPack } from './f1Slides'
import { artistsFromLesson, coverFromUnit } from './f4Media'
import type { Unit } from './types'

export const F1_UNIT_IDS = [
  'F1-U1-LOOK-RECORD',
  'F1-U2-ELEMENTS',
  'F1-U3-APPRECIATE',
  'F1-U4-WATERCOLOUR',
  'F1-U5-COLLAGE',
  'F1-U6-PAPER-SCULPTURE',
] as const

export const F1_LESSON_COUNTS = [3, 3, 3, 3, 3, 3] as const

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

export function unitsFromF1File(raw: YearFile | null | undefined): Unit[] {
  const units = raw?.units
  if (!Array.isArray(units) || units.length === 0) throw new Error('[f1] missing units[]')
  const built = units.map((unit, index) => {
    const lessons = playableLessons(unit.lessons)
    if (lessons.length !== F1_LESSON_COUNTS[index]) {
      throw new Error(`[f1] ${unit.id ?? ''} expected ${F1_LESSON_COUNTS[index] ?? 0} lessons`)
    }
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
  if (ids !== F1_UNIT_IDS.join(',')) {
    throw new Error(`[f1] expected units ${F1_UNIT_IDS.join(', ')} but got ${ids}`)
  }
  return built
}

/** F.1 units for the active locale (memoised per locale). */
export const getF1Units = perLocale<Unit[]>(() => {
  f1SlidesPack()
  return unitsFromF1File(contentJson<YearFile>('f1'))
})
