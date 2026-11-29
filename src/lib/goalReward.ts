/**
 * Completion star and one mid-path chest on the map1 path.
 * The star is only for a goal that has already passed.
 * The chest sits between path nodes and opens when that unit's lessons are done.
 */

export const GOAL_STAR_TITLE = 'reward.star' as const
export const GOAL_STAR_SUB = 'reward.star.sub' as const
/** Primary action on the star. Reuses the existing continue line. */
export const GOAL_STAR_CTA = 'tray.correct.cta' as const

export const PATH_CHEST_AWARD_PREFIX = 'path-chest:'

export function pathChestAwardKey(unitId: string): string {
  return `${PATH_CHEST_AWARD_PREFIX}${unitId}`
}

/** One star, and only after the goal has already been completed. */
export function showGoalStar(passed: boolean): boolean {
  return passed === true
}

/**
 * Index of the path node the chest follows.
 * A path of one node has no middle. Longer paths put the chest in the middle gap.
 */
export function midPathChestAfter(count: number): number | null {
  if (!Number.isFinite(count) || count < 2) return null
  return Math.floor((count - 1) / 2)
}

/** A point in the gap between two path nodes, clear of the upper label. */
export function midPathChestPoint(
  from: { x: number; y: number },
  to: { x: number; y: number },
): { x: number; y: number } {
  return {
    x: (from.x + to.x) / 2,
    y: from.y + (to.y - from.y) * 0.62,
  }
}

/** The chest opens when every lesson in the unit it follows is already done. */
export function unitGoalsDone(nodeIds: readonly string[], completed: (id: string) => boolean): boolean {
  if (nodeIds.length === 0) return false
  return nodeIds.every((id) => completed(id))
}
