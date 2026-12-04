import { MAP_ICONS } from '../../game/mapIcons'
import { SOFT_EVENTS } from '../../game/softMotion'
import { GOAL_STAR_CTA, GOAL_STAR_SUB, GOAL_STAR_TITLE } from '../../lib/goalReward'
import type { QuestCopy } from '../../lib/mapQuest'
import { t, useT } from '../../i18n'
import { BiKey, BiSpan } from './BilingualText'

/** One filled star. Static, so it stays visible when motion is off. */
function OneStar() {
  return (
    <svg width="36" height="36" viewBox="0 0 24 24" aria-hidden className="mx-auto h-9 w-9">
      <path
        fill="#0D9488"
        d="M12 2.4 14.7 8.8 21.6 9.5 16.5 14.2 17.9 21 12 17.6 6.1 21 7.5 14.2 2.4 9.5 9.3 8.8 Z"
      />
    </svg>
  )
}

/** One of the three toy chests. Closed, openable, and celebrating stay the same set. */
function ChestArt({ src, className = 'h-24 w-24' }: { src: string; className?: string }) {
  return <img src={src} alt="" width={160} height={160} decoding="async" className={`mx-auto object-contain ${className}`} />
}

function ChestLines({ name, status }: { name: QuestCopy; status: QuestCopy }) {
  const { locale, bilingual, zhSide } = useT()
  const side = bilingual ? zhSide : locale === 'en' ? 'en' : locale
  return (
    <>
      <span className="block text-slate-900">
        <BiSpan text={name[side]} alt={name.en} />
      </span>
      <span className="mt-0.5 block font-semibold text-[#0D9488]">
        <BiSpan text={status[side]} alt={status.en} />
      </span>
    </>
  )
}

/**
 * Mild completion star. Shown only after a goal has already passed.
 * The button reuses the existing continue line.
 */
export function GoalStar({ onContinue }: { onContinue: () => void }) {
  return (
    <section
      data-testid="reward-star"
      data-reward-motion="off"
      role="status"
      className="rounded-3xl border-2 border-[#0D9488] bg-white px-5 py-8 text-center"
    >
      <OneStar />
      <h3 className="mt-3 text-xl font-bold text-slate-900">
        <BiKey name={GOAL_STAR_TITLE} />
      </h3>
      <p className="mt-1 text-base font-bold text-[#0D9488]">
        <BiKey name={GOAL_STAR_SUB} />
      </p>
      <button
        type="button"
        data-testid="reward-star-cta"
        onClick={onContinue}
        className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-[#0D9488] px-6 text-base font-bold text-white hover:bg-[#0f766e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
      >
        <BiKey name={GOAL_STAR_CTA} />
      </button>
    </section>
  )
}

/** Chest marker on the path. The status line is the existing ready copy. */
export function PathChestMarker({
  ready,
  play = false,
  name,
  status,
}: {
  ready: boolean
  /** Map motion opt-in. The openable hint plays only while this is true. */
  play?: boolean
  name: QuestCopy
  status: QuestCopy
}) {
  const hint = ready && play
  return (
    <div
      data-testid="path-chest"
      data-path-chest={ready ? 'ready' : 'locked'}
      data-chest-hint={hint ? 'openable' : 'closed'}
      data-reward-motion="off"
      className="flex flex-col items-center"
    >
      <span className="relative inline-block">
        <ChestArt src={MAP_ICONS.chestClosed} />
        {hint ? (
          <img
            src={MAP_ICONS.chestOpenable}
            alt=""
            decoding="async"
            className="quest-chest-hint absolute inset-0 h-full w-full object-contain"
            style={{ animationDuration: `${SOFT_EVENTS.chestOpen.ms * 2}ms` }}
          />
        ) : null}
      </span>
      <span className="mt-1 block w-full rounded-xl border-2 border-[#0F766E]/20 border-b-4 border-b-[#0F766E] bg-white px-2 py-1 text-center text-xs font-bold leading-snug">
        <ChestLines name={name} status={status} />
      </span>
    </div>
  )
}

/**
 * Mild chest celebrate. Open and Later reuse the existing chest lines.
 * Later dismisses it. There is no countdown.
 */
export function PathChestCelebrate({
  opened,
  play = false,
  onOpen,
  onSkip,
}: {
  opened: boolean
  /** Map motion opt-in. Offer and open stay still when this is false. */
  play?: boolean
  onOpen: () => void
  onSkip: () => void
}) {
  const popping = play && opened
  return (
    <section
      data-testid="path-chest-celebrate"
      data-path-chest={opened ? 'open' : 'offer'}
      data-reward-motion={play ? 'on' : 'off'}
      data-soft-motion={popping ? SOFT_EVENTS.chestOpen.motion : 'off'}
      aria-label={t('mascot.chest')}
      className="mx-auto w-full max-w-md rounded-3xl border-2 border-[#0D9488] bg-white px-5 py-8 text-center"
    >
      <div className={popping ? 'quest-chest-pop' : undefined} data-chest-art={opened ? 'celebrating' : 'openable'}>
        <ChestArt src={opened ? MAP_ICONS.chestCelebrating : MAP_ICONS.chestOpenable} className="h-36 w-36" />
      </div>
      <h3 className="mt-3 text-xl font-bold text-slate-900">
        <BiKey name="mascot.chest" />
      </h3>
      <p
        data-path-chest-xp={opened ? 'shown' : 'offer'}
        className={
          opened
            ? `mt-3 inline-flex items-center rounded-full bg-[#0D9488] px-2.5 py-0.5 text-xs font-bold text-[#FFF9E9]${play ? ' quest-xp-pop' : ''}`
            : 'mt-1 text-base font-bold text-[#0D9488]'
        }
      >
        <BiKey name="mascot.chest.reward" />
      </p>
      {opened ? null : (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            data-testid="path-chest-open"
            onClick={onOpen}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#0D9488] px-5 text-base font-bold text-white hover:bg-[#0f766e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
          >
            <BiKey name="mascot.chest.cta" />
          </button>
          <button
            type="button"
            data-testid="path-chest-skip"
            onClick={onSkip}
            className="inline-flex min-h-11 items-center justify-center rounded-full border-2 border-[#0D9488] bg-white px-5 text-base font-bold text-[#0D9488] hover:bg-[#FFF9E9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
          >
            <BiKey name="mascot.chest.skip" />
          </button>
        </div>
      )}
    </section>
  )
}
