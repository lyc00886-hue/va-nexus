/**
 * Map-home sticky card.
 * On a phone or iPad, scrolling down folds the pinned homework card
 * and leaves a thin control that can open it again.
 * Further downward travel tucks that whole plate away: the year picker
 * and the folded homework bar leave together, and the parent card rails
 * leave with the scroll. A short scroll up brings the plate back.
 * The year picker is a separate control above that card.
 * A desktop fine pointer keeps the card open and keeps the rails.
 */

/** Phone, iPad portrait, and iPad landscape. A fine pointer at 1280px or wider stays open. */
export const QUEST_CHROME_FOLD_MQ =
  '(max-width: 1279px), ((max-width: 1366px) and (pointer: coarse))'

/** Further downward distance, in px, before an open card folds. */
export const QUEST_CHROME_FOLD_PX = 28

/**
 * Further downward distance, in px, after the card is folded,
 * before the year picker and the folded bar leave together.
 */
export const QUEST_CHROME_AWAY_PX = 72

/** Upward distance, in px, before a tucked plate comes back. */
export const QUEST_CHROME_SHOW_PX = 12

export type QuestChromeFoldStep = {
  scrollY: number
  /** Change since the previous scroll event. Positive is downward. */
  delta: number
  folded: boolean
  /** Phone or iPad. Desktop stays open. */
  foldable: boolean
  /**
   * Scroll position when the student opened the card.
   * Negative means the card may fold from the top of the page.
   * A non-finite value holds the card open until layout settles.
   */
  openedAt: number
  now: number
  /** Ignore scroll until this time so a height change cannot fold the card again. */
  settleUntil: number
}

/** True when a restored scroll position should start folded. */
export function questChromeStartsFolded(scrollY: number, foldable: boolean): boolean {
  return foldable && Math.max(0, scrollY) >= QUEST_CHROME_FOLD_PX
}

/**
 * True when a restored scroll position should start with the plate tucked away.
 * The year picker and the folded bar leave together.
 */
export function questChromeStartsAway(scrollY: number, foldable: boolean): boolean {
  return foldable && Math.max(0, scrollY) >= QUEST_CHROME_FOLD_PX + QUEST_CHROME_AWAY_PX
}

/**
 * Parent teal rails and rounded corners stay at the top of the page.
 * Once a phone or iPad has scrolled far enough to fold the card, those rails leave.
 * Desktop keeps them.
 */
export function questChromeRailsOff(scrollY: number, foldable: boolean): boolean {
  return foldable && Math.max(0, scrollY) >= QUEST_CHROME_FOLD_PX
}

export type QuestChromePlateStep = {
  scrollY: number
  /** Change since the previous scroll event. Positive is downward. */
  delta: number
  folded: boolean
  /** Phone or iPad. Desktop keeps the plate on screen. */
  foldable: boolean
  away: boolean
  /** Travel accumulated while the folded plate is still shown, or while it is away. */
  acc: number
  now: number
  /** Ignore scroll until this time so opening the card cannot tuck it again. */
  settleUntil: number
}

/**
 * After the homework card is folded, further downward travel tucks the whole plate.
 * Scroll up, or returning above the fold line, brings the year picker and the bar back together.
 */
export function stepQuestChromePlate(step: QuestChromePlateStep): { away: boolean; acc: number } {
  if (!step.foldable || step.now < step.settleUntil || Math.max(0, step.scrollY) < QUEST_CHROME_FOLD_PX) {
    return { away: false, acc: 0 }
  }
  if (!step.folded) return { away: false, acc: 0 }
  if (Math.abs(step.delta) < 1) return { away: step.away, acc: step.acc }
  const sameWay = step.acc === 0 || Math.sign(step.delta) === Math.sign(step.acc)
  const acc = sameWay ? step.acc + step.delta : step.delta
  if (!step.away && acc >= QUEST_CHROME_AWAY_PX) return { away: true, acc: 0 }
  if (step.away && acc <= -QUEST_CHROME_SHOW_PX) return { away: false, acc: 0 }
  return { away: step.away, acc }
}

export function stepQuestChromeFold(step: QuestChromeFoldStep): { folded: boolean } {
  if (!step.foldable) return { folded: false }
  if (step.now < step.settleUntil) return { folded: step.folded }
  if (step.delta <= 0 || step.folded) return { folded: step.folded }
  if (!Number.isFinite(step.openedAt)) return { folded: false }
  const y = Math.max(0, step.scrollY)
  const origin = step.openedAt >= 0 ? step.openedAt : 0
  if (y < origin + QUEST_CHROME_FOLD_PX) return { folded: false }
  return { folded: true }
}
