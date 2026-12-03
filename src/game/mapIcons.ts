/**
 * Official map1 remake icons. One set, cream and teal, true RGBA.
 * Empty covers stay empty: these faces are node chrome, not unit covers.
 */

import type { QuestNodeProgress } from '../lib/questPathLayout'

export const MAP_ICON_DIR = '/content/learning-map-illustrations/map1'

export const MAP_ICONS = {
  nodeEmpty: `${MAP_ICON_DIR}/node-empty.png`,
  nodeLocked: `${MAP_ICON_DIR}/node-locked.png`,
  nodeCompleted: `${MAP_ICON_DIR}/node-completed.png`,
  nodeCurrent: `${MAP_ICON_DIR}/node-current.png`,
  iconLock: `${MAP_ICON_DIR}/icon-lock.png`,
  iconCheckmark: `${MAP_ICON_DIR}/icon-checkmark.png`,
  chestClosed: `${MAP_ICON_DIR}/chest-closed.png`,
  chestOpenable: `${MAP_ICON_DIR}/chest-openable.png`,
  chestCelebrating: `${MAP_ICON_DIR}/chest-celebrating.png`,
  pointsPlusOne: `${MAP_ICON_DIR}/points-plus-one.png`,
  arrowSmall: `${MAP_ICON_DIR}/arrow-small.png`,
} as const

/**
 * Ring-node face. A covered locked node keeps the empty cream disc so the
 * existing cover can sit in the middle. A covered empty slot never gets a new picture.
 */
export function mapNodeFace(progress: QuestNodeProgress, hasCover: boolean): string {
  if (progress === 'current') return MAP_ICONS.nodeCurrent
  if (progress === 'done') return MAP_ICONS.nodeCompleted
  if (progress === 'locked') return hasCover ? MAP_ICONS.nodeEmpty : MAP_ICONS.nodeLocked
  return MAP_ICONS.nodeEmpty
}
