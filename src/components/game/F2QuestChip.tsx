import { t, useT } from '../../i18n'
import { F2_QUEST_CHIP, type QuestFormId } from '../../lib/mapQuest'

const CHIP =
  'min-h-9 rounded-full border border-[#0D9488] px-3 py-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]'

/** Form 2 opener. It sits outside the year-button row and uses the issued chip copy. */
export function F2QuestChip({ form, onChoose }: { form: QuestFormId; onChoose: (id: QuestFormId) => void }) {
  const { locale } = useT()
  const selected = form === F2_QUEST_CHIP.id
  return (
    <div data-f2-quest-chip className="mt-2">
      <button
        type="button"
        data-quest-chip={F2_QUEST_CHIP.id}
        data-map-chip="f2"
        aria-pressed={selected}
        onClick={() => onChoose(selected ? 's4' : 's2')}
        className={selected ? `${CHIP} bg-[#0D9488] text-[#FFF9E9]` : `${CHIP} bg-white text-[#0D9488]`}
      >
        <span>{t('map.chip.f2')}</span>
        <span className="font-normal"> · {F2_QUEST_CHIP.name[locale]}</span>
      </button>
    </div>
  )
}
