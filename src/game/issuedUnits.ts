/**
 * Shared builder for issued Form 2–6 lesson files.
 * Quiz rows stay the lesson-embedded questions, including recorded empty answers.
 */
import { fillAnswersOf, type ContentLesson } from './content'
import { lessonFromContent } from './curriculum'
import { artistsFromLesson } from './f4Media'
import { coverForStudent } from './issuedPackImage'
import type { Unit } from './types'

export type IssuedLesson = ContentLesson & {
  coverImage?: unknown
  coverCredit?: unknown
  artistIds?: unknown
  artistMedia?: unknown
}

export type IssuedUnit = {
  id?: string
  title?: string
  intro?: string
  coverImage?: unknown
  coverCredit?: unknown
  lessons?: IssuedLesson[]
}

export type IssuedYearFile = {
  locale?: string
  units?: IssuedUnit[]
}

function playable(lessons: IssuedLesson[] | undefined): IssuedLesson[] {
  return (lessons ?? []).filter(
    (lesson): lesson is IssuedLesson =>
      Boolean(lesson) &&
      typeof lesson.id === 'string' &&
      lesson.id.length > 0 &&
      Array.isArray(lesson.cards) &&
      Array.isArray(lesson.quiz),
  )
}

/** Replace signed unit slots. Live units that are not in `ids` stay in order. */
export function overlayIssuedUnits<T extends { id?: string }>(
  live: T[] | undefined,
  issued: T[] | undefined,
  ids: readonly string[],
): T[] {
  const next = new Map(
    (issued ?? [])
      .filter((unit): unit is T & { id: string } => typeof unit.id === 'string' && ids.includes(unit.id))
      .map((unit) => [unit.id, unit]),
  )
  for (const id of ids) {
    if (!next.has(id)) throw new Error(`[issued] missing signed unit ${id}`)
  }
  const seen = new Set<string>()
  const units = (live ?? []).map((unit) => {
    if (!unit.id || !next.has(unit.id)) return unit
    seen.add(unit.id)
    return next.get(unit.id) as T
  })
  for (const id of ids) {
    if (!seen.has(id)) throw new Error(`[issued] live pack has no slot for ${id}`)
  }
  return units
}

export function unitsFromIssuedYear(
  raw: IssuedYearFile | null | undefined,
  ids: readonly string[],
  counts: readonly number[],
  label: string,
): Unit[] {
  const units = raw?.units
  if (!Array.isArray(units) || units.length === 0) throw new Error(`[${label}] missing units[]`)
  const built = units.map((unit, index) => {
    const lessons = playable(unit.lessons)
    const expected = counts[index] ?? 0
    if (lessons.length !== expected) {
      throw new Error(`[${label}] ${unit.id ?? ''} expected ${expected} lessons`)
    }
    const pool = fillAnswersOf(lessons)
    return {
      id: unit.id ?? '',
      title: unit.title ?? '',
      subtitle: unit.intro ?? '',
      ...coverForStudent(unit),
      nodes: lessons.map((lesson) => {
        const node = lessonFromContent(lesson, pool)
        const artists = artistsFromLesson(lesson)
        return { ...node, demo: false, ...coverForStudent(lesson), ...(artists ? { artists } : {}) }
      }),
    }
  })
  const got = built.map((unit) => unit.id).join(',')
  if (got !== ids.join(',')) throw new Error(`[${label}] expected units ${ids.join(', ')} but got ${got}`)
  return built
}
