import { t, useT } from '../../i18n'
import { F2_QUEST_CHIP, F3_QUEST_CHIP, type QuestFormId } from '../../lib/mapQuest'

const CHIP =
  'min-h-9 rounded-full border border-[#0D9488] px-3 py-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]'

const CHIPS = [
  { spec: F2_QUEST_CHIP, label: 'map.chip.f2' as const, mark: 'f2' },
  { spec: F3_QUEST_CHIP, label: 'map.chip.f3' as const, mark: 'f3' },
] as const

/** Form 2 and Form 3 openers. They sit beside the Form 1 chip, outside the year-button row. */
export function F2F3QuestChips({ form, onChoose }: { form: QuestFormId; onChoose: (id: QuestFormId) => void }) {
  const { locale } = useT()
  return (
    <>
      {CHIPS.map(({ spec, label, mark }) => {
        const selected = form === spec.id
        return (
          <div key={spec.id} className="mt-2 w-fit">
            <button
              type="button"
              data-quest-chip={spec.id}
              data-map-chip={mark}
              aria-pressed={selected}
              onClick={() => onChoose(selected ? 's4' : spec.id)}
              className={selected ? `${CHIP} bg-[#0D9488] text-[#FFF9E9]` : `${CHIP} bg-white text-[#0D9488]`}
            >
              <span>{t(label)}</span>
              <span className="font-normal"> · {spec.name[locale]}</span>
            </button>
          </div>
        )
      })}
    </>
  )
}
