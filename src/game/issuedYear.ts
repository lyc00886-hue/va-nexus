/**
 * Same year-file shape as the Form 1 and Form 4 loaders.
 * In-scope units replace matching live units. Other live units stay.
 */
import { fillAnswersOf, type ContentLesson } from './content'
import { lessonFromContent } from './curriculum'
import { artistsFromLesson, coverFromUnit } from './f4Media'
import type { IssuedLesson, IssuedYearFile } from './issuedPack'
import type { Unit } from './types'

type YearLesson = ContentLesson & IssuedLesson & {
  artistIds?: unknown
  artistMedia?: unknown
  coverImage?: unknown
  coverCredit?: unknown
}

function playableLessons(lessons: YearLesson[] | undefined): YearLesson[] {
  return (lessons ?? []).filter(
    (lesson): lesson is YearLesson =>
      Boolean(lesson) &&
      typeof lesson.id === 'string' &&
      lesson.id.length > 0 &&
      Array.isArray(lesson.cards) &&
      Array.isArray(lesson.quiz),
  )
}

export function unitsFromIssuedFile(
  raw: IssuedYearFile | null | undefined,
  ids: readonly string[],
  counts: readonly number[],
  label: string,
): Unit[] {
  const units = raw?.units
  if (!Array.isArray(units) || units.length === 0) throw new Error(`[${label}] missing units[]`)
  const built = units.map((unit, index) => {
    const lessons = playableLessons(unit.lessons as YearLesson[] | undefined)
    if (lessons.length !== counts[index]) {
      throw new Error(`[${label}] ${unit.id ?? ''} expected ${counts[index] ?? 0} lessons`)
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
  const got = built.map((unit) => unit.id).join(',')
  if (got !== ids.join(',')) throw new Error(`[${label}] expected units ${ids.join(', ')} but got ${got}`)
  return built
}

/** Replace named live units with the issued units. Every other live unit stays. */
export function overlayIssuedUnits<T extends { id?: string }>(
  live: T[] | undefined,
  issued: readonly { id?: string }[] | undefined,
  ids: readonly string[],
  label: string,
): T[] {
  const next = issued ?? []
  const got = next.map((unit) => unit.id ?? '').join(',')
  if (got !== ids.join(',')) throw new Error(`[${label}] expected issued units ${ids.join(', ')} but got ${got}`)
  const liveIds = new Set((live ?? []).map((unit) => unit.id ?? ''))
  for (const id of ids) {
    if (!liveIds.has(id)) throw new Error(`[${label}] live pack missing ${id}`)
  }
  const byId = new Map(next.map((unit) => [unit.id ?? '', unit]))
  return (live ?? []).map((unit) => (byId.get(unit.id ?? '') as T | undefined) ?? unit)
}
