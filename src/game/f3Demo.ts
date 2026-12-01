/**
 * Form 3 learning-map pack.
 * Files: the issued map-lessons/f3 trio.
 * Question bank: map-questions/f2-f3-quizzes and its locale twins.
 * Slide copy: slides/f2-f6-in-scope-slides.json, read by issuedSlidesPack.
 * Same Learning Map shape as the Form 1 pack.
 * Year buttons stay Form 4, Form 5, and Form 6.
 */
import { perLocale } from '../i18n'
import { issuedSlidesPack } from './f2f6Slides'
import { issuedLessons } from './issuedPack'
import { unitsFromIssuedFile } from './issuedYear'
import type { Unit } from './types'

export const F3_UNIT_IDS = [
  'F3-U1-MIXED-MEDIA',
  'F3-U2-HERITAGE-PATTERN',
  'F3-U3-ASSEMBLAGE',
  'F3-U4-PHOTO',
  'F3-U5-THEME-DESIGN',
  'F3-U6-PROCESS',
] as const

export const F3_LESSON_COUNTS = [3, 3, 3, 3, 3, 3] as const

/** F.3 units for the active locale (memoised per locale). */
export const getF3Units = perLocale<Unit[]>((locale) => {
  issuedSlidesPack()
  return unitsFromIssuedFile(issuedLessons('f3', locale), F3_UNIT_IDS, F3_LESSON_COUNTS, 'f3')
})
