/**
 * Form 2 learning-map pack.
 * Files: the issued map-lessons/f2 trio.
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

export const F2_UNIT_IDS = [
  'F2-U1-PEN',
  'F2-U2-PRINTMAKING',
  'F2-U3-INK',
  'F2-U4-CLAY',
  'F2-U5-THEME-STORY',
  'F2-U6-SHARED-PLACES',
] as const

export const F2_LESSON_COUNTS = [3, 3, 3, 3, 3, 3] as const

/** F.2 units for the active locale (memoised per locale). */
export const getF2Units = perLocale<Unit[]>((locale) => {
  issuedSlidesPack()
  return unitsFromIssuedFile(issuedLessons('f2', locale), F2_UNIT_IDS, F2_LESSON_COUNTS, 'f2')
})
