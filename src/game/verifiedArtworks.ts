/**
 * Verified free-licence appreciation works the classroom may cite.
 * Already-live Form 4 unit 3 lessons 2–4 and closed Form 5 unit 3 grids stay
 * as shipped. This line adds the two Form 4 unit 3 lesson 1 plates after them.
 * Sources and introductions are the live lesson records.
 */

export const VERIFIED_APPRECIATION_LESSONS = [
  'F4-U3-L2',
  'F4-U3-L3',
  'F4-U3-L4',
  'F5-U3-L1',
  'F5-U3-L2',
  'F5-U3-L3',
  'F5-U3-L4',
  'F4-U3-L1',
] as const

export type VerifiedLessonId = (typeof VERIFIED_APPRECIATION_LESSONS)[number]

export type VerifiedWork = {
  lessonId: VerifiedLessonId
  side: 'left' | 'right'
  image: string
  title: string
  artist: string
  year: string
  source: string
  intro: string
}

type Plate = {
  image?: string
  title?: string
  artist?: string
  year?: string
  source?: string
  intro?: string
}

export type AppreciationPack = {
  units?: {
    lessons?: {
      id?: string
      quiz?: { type?: string; plate?: Plate; right?: Plate }[]
    }[]
  }[]
}

function plateOf(lessonId: string, side: 'left' | 'right', plate: Plate | undefined): VerifiedWork {
  if (!plate?.image || !plate.title || !plate.artist || !plate.year || !plate.source || !plate.intro) {
    throw new Error(`[verified-artworks] ${lessonId} ${side} is incomplete`)
  }
  return {
    lessonId: lessonId as VerifiedLessonId,
    side,
    image: plate.image,
    title: plate.title,
    artist: plate.artist,
    year: plate.year,
    source: plate.source,
    intro: plate.intro,
  }
}

function plateComplete(plate: Plate | undefined): plate is Plate & {
  image: string
  title: string
  artist: string
  year: string
  source: string
  intro: string
} {
  return Boolean(plate?.image && plate.title && plate.artist && plate.year && plate.source && plate.intro)
}

/** Dual-read plates from one content pack. An empty TO VERIFY slot stays off this list. */
export function verifiedWorksFromPack(pack: AppreciationPack): VerifiedWork[] {
  const wanted = new Set<string>(VERIFIED_APPRECIATION_LESSONS)
  const found = new Map<string, VerifiedWork[]>()
  for (const unit of pack.units ?? []) {
    for (const lesson of unit.lessons ?? []) {
      if (!lesson.id || !wanted.has(lesson.id)) continue
      const dual = (lesson.quiz ?? []).find((quiz) => quiz.type === 'dualRead')
      if (!plateComplete(dual?.plate) || !plateComplete(dual?.right)) continue
      found.set(lesson.id, [
        plateOf(lesson.id, 'left', dual.plate),
        plateOf(lesson.id, 'right', dual.right),
      ])
    }
  }
  return VERIFIED_APPRECIATION_LESSONS.filter((id) => found.has(id)).flatMap((id) => found.get(id) ?? [])
}

/** Live grids first, then this line's two works. Incomplete slots are omitted. */
export function verifiedAppreciationList(f4: AppreciationPack, f5: AppreciationPack): VerifiedWork[] {
  const byLesson = new Map<string, VerifiedWork[]>()
  for (const work of [...verifiedWorksFromPack(f4), ...verifiedWorksFromPack(f5)]) {
    const rows = byLesson.get(work.lessonId) ?? []
    rows.push(work)
    byLesson.set(work.lessonId, rows)
  }
  return VERIFIED_APPRECIATION_LESSONS.flatMap((id) => byLesson.get(id) ?? [])
}

export function verifiedWorksForLesson(works: readonly VerifiedWork[], lessonId: string): VerifiedWork[] {
  return works.filter((work) => work.lessonId === lessonId)
}

/** Official plate for this line: Form 4 unit 3 lesson 1, the two Tuileries gardens. */
export const COMPARE_LESSON_ID = 'F4-U3-L1'

const APPROVED_SOURCES = [
  'Metropolitan Museum of Art',
  'The Met',
  'Art Institute of Chicago',
  'Rijksmuseum',
  'Wikimedia Commons',
] as const

const VERIFIED_COMPARE_PREFIXES = [
  '/content/learning-map-illustrations/f4-pd/',
  '/content/learning-map-illustrations/f5-pd/',
  '/content/learning-map-illustrations/met-open/',
] as const

function mentionsTate(value: string): boolean {
  return /tate\.org\.uk|\bTate\b/.test(value)
}

/** True when the source names an approved museum or commons collection. */
export function approvedComparisonSource(source: string): boolean {
  const text = source.trim()
  if (!text || mentionsTate(text)) return false
  return APPROVED_SOURCES.some((name) => text.includes(name))
}

/**
 * A comparison choice must already be a verified local plate from an approved source.
 * Homemade frames, shop-sign close-ups, and street photos are refused.
 */
export function comparisonChoiceAllowed(work: { image?: string; source?: string }): boolean {
  const image = work.image?.trim() ?? ''
  const source = work.source?.trim() ?? ''
  if (!image || mentionsTate(image) || mentionsTate(source)) return false
  if (!VERIFIED_COMPARE_PREFIXES.some((prefix) => image.startsWith(prefix))) return false
  return approvedComparisonSource(source)
}

/** Verified comparison works for the live lesson, and only those the gate allows. */
export function lessonComparisonWorks(works: readonly VerifiedWork[]): VerifiedWork[] {
  return works.filter((work) => work.lessonId === COMPARE_LESSON_ID && comparisonChoiceAllowed(work))
}
