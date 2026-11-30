/**
 * Map-home sticky card.
 * On a phone or iPad, scrolling down folds the pinned homework card
 * and leaves a thin control that can open it again.
 * The year picker is a separate control above that card.
 * A desktop fine pointer keeps the card open.
 */

/** Phone, iPad portrait, and iPad landscape. A fine pointer at 1280px or wider stays open. */
export const QUEST_CHROME_FOLD_MQ =
  '(max-width: 1279px), ((max-width: 1366px) and (pointer: coarse))'

/** Further downward distance, in px, before an open card folds. */
export const QUEST_CHROME_FOLD_PX = 28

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
