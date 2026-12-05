import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import type { QuestFormId } from '../../lib/mapQuest'
import { useQuestMotionPlay } from '../../lib/useQuestForm'
import { BiKey } from './BilingualText'
import { F1SlidesEntry } from './F1SlidesEntry'
import { F4SlidesEntry } from './F4SlidesEntry'
import { IssuedSlidesEntry } from './IssuedSlidesEntry'

/**
 * One map1 classroom-slides fold.
 * The title is the issued slides label. It does not share state with the year control or homework.
 * Form 4 keeps the issued open link and the demo decks in this same fold, so they are not a second frame.
 */
export function ClassroomSlidesFold({
  form,
  unitIds,
}: {
  form: QuestFormId
  unitIds: readonly string[]
}) {
  const [open, setOpen] = useState(false)
  const playSoft = useQuestMotionPlay()
  return (
    <section
      data-classroom-slides="fold"
      data-classroom-slides-state={open ? 'open' : 'folded'}
      data-soft-motion={playSoft ? 'on' : 'off'}
      className="rounded-3xl border-2 border-[#0D9488] bg-white px-4 py-3"
    >
      <button
        type="button"
        data-classroom-slides-toggle
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl text-left text-base font-bold text-[#0D9488] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
      >
        <span className="min-w-0 flex-1">
          <BiKey name="lesson.slides.label" />
        </span>
        {open ? <ChevronUp className="h-5 w-5 shrink-0" aria-hidden /> : <ChevronDown className="h-5 w-5 shrink-0" aria-hidden />}
      </button>
      {open ? (
        <div className={playSoft ? 'mt-1 quest-panel-in' : 'mt-1'}>
          <p className="text-sm leading-relaxed text-slate-600">
            <BiKey name="lesson.slides.hint" />
          </p>
          {form === 's4' ? <F4SlidesEntry heading={false} /> : null}
          {form === 's1' ? <F1SlidesEntry heading={false} /> : null}
          {form !== 's1' ? <IssuedSlidesEntry unitIds={unitIds} heading={false} /> : null}
        </div>
      ) : null}
    </section>
  )
}
