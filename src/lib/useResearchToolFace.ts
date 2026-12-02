import { useMemo } from 'react'
import { useGame } from '../context/GameContext'
import { getF1Units } from '../game/f1Demo'
import { getF2Units } from '../game/f2Demo'
import { getF3Units } from '../game/f3Demo'
import { getF4Units } from '../game/f4Demo'
import { getF5Units } from '../game/f5Demo'
import { getF6Units } from '../game/f6Demo'
import { FORM_LOOK_GRADE, researchToolFace, type ResearchToolFace } from './researchToolPair'
import { useQuestForm } from './useQuestForm'

export function useResearchToolFace(): ResearchToolFace | null {
  const { currentNodeId } = useGame()
  const [form] = useQuestForm()
  const f1 = getF1Units()
  const f2 = getF2Units()
  const f3 = getF3Units()
  const f4 = getF4Units()
  const f5 = getF5Units()
  const f6 = getF6Units()
  return useMemo(
    () =>
      researchToolFace(
        [
          { grade: 'f1', units: f1 },
          { grade: 'f2', units: f2 },
          { grade: 'f3', units: f3 },
          { grade: 'f4', units: f4 },
          { grade: 'f5', units: f5 },
          { grade: 'f6', units: f6 },
        ],
        currentNodeId,
        FORM_LOOK_GRADE[form],
      ),
    [f1, f2, f3, f4, f5, f6, currentNodeId, form],
  )
}
