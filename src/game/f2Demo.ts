/**
 * Form 2 learning-map pack.
 * Files live in the issued s6 pack. Year buttons stay Form 4, Form 5, and Form 6.
 */
import { perLocale } from '../i18n'
import { f2f6SlidesPack } from './f2f6Slides'
import { issuedF2File } from './issuedSources'
import { unitsFromIssuedYear } from './issuedUnits'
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
  f2f6SlidesPack()
  return unitsFromIssuedYear(issuedF2File(locale), F2_UNIT_IDS, F2_LESSON_COUNTS, 'f2')
})
