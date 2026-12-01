/**
 * Issued Form 2–6 pack. Files stay byte-identical under src/content/issued.
 * Lesson text is read from here. Standalone quiz files stay in the pack
 * and are not copied back onto the lesson files.
 */
import type { Locale } from '../i18n'
import f2Hant from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s5/map-lessons/f2.json'
import f2Hans from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s5/map-lessons/f2.zh-Hans.json'
import f2En from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s5/map-lessons/f2.en.json'
import f3Hant from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s5/map-lessons/f3.json'
import f3Hans from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s5/map-lessons/f3.zh-Hans.json'
import f3En from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s5/map-lessons/f3.en.json'
import f4Hant from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s5/map-lessons/f4-in-scope.json'
import f4Hans from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s5/map-lessons/f4-in-scope.zh-Hans.json'
import f4En from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s5/map-lessons/f4-in-scope.en.json'
import f5Hant from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s5/map-lessons/f5-u1.json'
import f5Hans from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s5/map-lessons/f5-u1.zh-Hans.json'
import f5En from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s5/map-lessons/f5-u1.en.json'
import f6Hant from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s5/map-lessons/f6-u1.json'
import f6Hans from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s5/map-lessons/f6-u1.zh-Hans.json'
import f6En from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s5/map-lessons/f6-u1.en.json'
import slidesFile from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s5/slides/f2-f6-in-scope-slides.json'

export type IssuedLesson = {
  id?: string
  cards?: unknown
  quiz?: unknown
}

export type IssuedUnit = {
  id?: string
  title?: string
  intro?: string
  coverImage?: unknown
  coverCredit?: unknown
  lessons?: IssuedLesson[]
}

export type IssuedYearFile = { units?: IssuedUnit[] }

export type IssuedSlideCard = {
  n?: number
  role?: string
  'zh-Hant'?: string[]
  'zh-Hans'?: string[]
  en?: string[]
}

export type IssuedSlideUnit = {
  id?: string
  gammaId?: string
  doNotOverwriteGamma?: boolean
  title?: { 'zh-Hant'?: string; 'zh-Hans'?: string; en?: string }
  cards?: IssuedSlideCard[]
}

export type IssuedSlidesFile = {
  doNotOverwriteGamma?: boolean
  units?: IssuedSlideUnit[]
}

export type IssuedLessonName = 'f2' | 'f3' | 'f4-in-scope' | 'f5-u1' | 'f6-u1'

function pick<T>(locale: Locale, hant: T, hans: T, en: T): T {
  if (locale === 'en') return en
  if (locale === 'zh-Hans') return hans
  return hant
}

const LESSONS: Record<IssuedLessonName, { hant: IssuedYearFile; hans: IssuedYearFile; en: IssuedYearFile }> = {
  f2: { hant: f2Hant, hans: f2Hans, en: f2En },
  f3: { hant: f3Hant, hans: f3Hans, en: f3En },
  'f4-in-scope': { hant: f4Hant, hans: f4Hans, en: f4En },
  'f5-u1': { hant: f5Hant, hans: f5Hans, en: f5En },
  'f6-u1': { hant: f6Hant, hans: f6Hans, en: f6En },
}

export function issuedLessons(name: IssuedLessonName, locale: Locale): IssuedYearFile {
  const row = LESSONS[name]
  return pick(locale, row.hant, row.hans, row.en)
}

export function issuedSlidesFile(): IssuedSlidesFile {
  return slidesFile as IssuedSlidesFile
}
