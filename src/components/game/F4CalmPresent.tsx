import { useMemo, useState } from 'react'
import { F4_COMMUNITY_STEP_COUNT } from './F4CommunityInteractive'
import { SlideDeckStage, type DeckSlide } from './SlideDeckStage'
import { useQuestMotionPlay } from '../../lib/useQuestForm'

function communitySlide(step: number): string {
  return `/content/f4-community-interactive/slide-${String(step).padStart(2, '0')}.jpg`
}

/** Calm in-app pages for the Form 4 open control. The Gamma editor stays closed. */
export function F4CalmPresent() {
  const playSoft = useQuestMotionPlay()
  const [index, setIndex] = useState(0)
  const [theatre, setTheatre] = useState(true)
  const slides = useMemo<DeckSlide[]>(
    () =>
      Array.from({ length: F4_COMMUNITY_STEP_COUNT }, (_, offset) => {
        const step = offset + 1
        return {
          key: String(step),
          lines: [],
          image: communitySlide(step),
          title: step === 1,
        }
      }),
    [],
  )
  return (
    <SlideDeckStage
      deckId="f4-community-art"
      slides={slides}
      index={index}
      onIndex={setIndex}
      playSoft={playSoft}
      theatre={theatre}
      onTheatre={setTheatre}
    />
  )
}
