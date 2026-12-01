/**
 * Form 3 learning-map pack.
 * Files live in the issued s6 pack. Year buttons stay Form 4, Form 5, and Form 6.
 */
import { perLocale } from '../i18n'
import { f2f6SlidesPack } from './f2f6Slides'
import { issuedF3File } from './issuedSources'
import { unitsFromIssuedYear } from './issuedUnits'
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
  f2f6SlidesPack()
  return unitsFromIssuedYear(issuedF3File(locale), F3_UNIT_IDS, F3_LESSON_COUNTS, 'f3')
})
