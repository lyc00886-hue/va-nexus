import { currentUnitFace, type CropAskGrade } from './cropAsk.ts'
import type { QuestFormId } from './mapQuest.ts'

export type ResearchToolUnit = {
  id: string
  title: string
  nodes?: readonly { id: string }[]
}

export type ResearchToolFace = {
  grade: CropAskGrade
  id: string
  title: string
}

/** Form 4 unit 2 stays paused off the live map. Look closely does not enter it. */
export const PAUSED_LOOK_UNIT_ID = 'F4-U2-DRAW-DESIGN'

export const FORM_LOOK_GRADE: Record<QuestFormId, CropAskGrade> = {
  s1: 'f1',
  s2: 'f2',
  s3: 'f3',
  s4: 'f4',
  s5: 'f5',
  s6: 'f6',
}

/**
 * The unit Look closely follows.
 * It stays inside the selected year. A current course node is used only when
 * that node sits in the selected year and is not the paused Form 4 unit 2.
 * With no matching node, the first usable unit of that year is used.
 * It does not fall through to the Form 4 intro when another year is selected.
 */
export function researchToolFace(
  packs: readonly { grade: CropAskGrade; units: readonly ResearchToolUnit[] }[],
  currentNodeId: string | null,
  selected: CropAskGrade,
): ResearchToolFace | null {
  const pack = packs.find((item) => item.grade === selected)
  if (!pack) return null
  const units = pack.units.filter((unit) => unit.id !== PAUSED_LOOK_UNIT_ID)
  if (currentNodeId) {
    for (const unit of units) {
      if (!unit.nodes?.some((node) => node.id === currentNodeId)) continue
      const face = currentUnitFace([unit], unit.id)
      if (face) return { grade: pack.grade, id: face.id, title: face.title }
    }
  }
  const face = currentUnitFace(units, null)
  if (!face) return null
  return { grade: pack.grade, id: face.id, title: face.title }
}
