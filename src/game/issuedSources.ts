/**
 * Locale files from the issued s6 pack. Bytes stay the pack files.
 */
import type { Locale } from '../i18n'
import f2en from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s6/map-lessons/f2.en.json'
import f2hant from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s6/map-lessons/f2.json'
import f2hans from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s6/map-lessons/f2.zh-Hans.json'
import f3en from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s6/map-lessons/f3.en.json'
import f3hant from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s6/map-lessons/f3.json'
import f3hans from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s6/map-lessons/f3.zh-Hans.json'
import f4en from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s6/map-lessons/f4-in-scope.en.json'
import f4hant from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s6/map-lessons/f4-in-scope.json'
import f4hans from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s6/map-lessons/f4-in-scope.zh-Hans.json'
import f5en from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s6/map-lessons/f5-u1.en.json'
import f5hant from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s6/map-lessons/f5-u1.json'
import f5hans from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s6/map-lessons/f5-u1.zh-Hans.json'
import f6en from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s6/map-lessons/f6-u1.en.json'
import f6hant from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s6/map-lessons/f6-u1.json'
import f6hans from '../content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s6/map-lessons/f6-u1.zh-Hans.json'
import type { IssuedYearFile } from './issuedUnits'

function pick(locale: Locale, files: Record<Locale, unknown>): IssuedYearFile {
  return files[locale] as IssuedYearFile
}

export function issuedF2File(locale: Locale): IssuedYearFile {
  return pick(locale, { 'zh-Hant': f2hant, 'zh-Hans': f2hans, en: f2en })
}

export function issuedF3File(locale: Locale): IssuedYearFile {
  return pick(locale, { 'zh-Hant': f3hant, 'zh-Hans': f3hans, en: f3en })
}

export function issuedF4File(locale: Locale): IssuedYearFile {
  return pick(locale, { 'zh-Hant': f4hant, 'zh-Hans': f4hans, en: f4en })
}

export function issuedF5File(locale: Locale): IssuedYearFile {
  return pick(locale, { 'zh-Hant': f5hant, 'zh-Hans': f5hans, en: f5en })
}

export function issuedF6File(locale: Locale): IssuedYearFile {
  return pick(locale, { 'zh-Hant': f6hant, 'zh-Hans': f6hans, en: f6en })
}
