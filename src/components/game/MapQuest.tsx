import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, ChevronUp } from 'lucide-react'
import { useGame } from '../../context/GameContext'
import { useSen } from '../../context/SenContext'
import { OTTER_CHEST_XP } from '../../game/otterMascot'
import { isCommunityCaseLesson } from '../../game/communityCases'
import { getF1Units } from '../../game/f1Demo'
import { getF2Units } from '../../game/f2Demo'
import { getF3Units } from '../../game/f3Demo'
import { F2_SLIDE_IDS, F3_SLIDE_IDS, F4_IN_SCOPE_SLIDE_IDS, F5_SLIDE_IDS, F6_SLIDE_IDS } from '../../game/f2f6Slides'
import { getF4Units } from '../../game/f4Demo'
import { getF5Units } from '../../game/f5Demo'
import { getF6Units } from '../../game/f6Demo'
import type { Unit } from '../../game/types'
import { getLocale, useT, type MessageKey } from '../../i18n'
import { englishAlt } from '../../lib/bilingualCatalog'
import { beginGestureAutoRead, stopGestureAutoRead } from '../../lib/gestureAutoRead'
import { openingCardSpeech, speechSeparator } from '../../lib/lessonStepReading'
import { loadPresentation, useTeacherPresentation } from '../../lib/lessonPresentation'
import { speakDuringGesture } from '../../lib/useSpeech'
import { midPathChestAfter, midPathChestPoint, pathChestAwardKey, unitGoalsDone } from '../../lib/goalReward'
import { pathChestCopy, QUEST_CHROME, questXpMoves, type QuestFormId } from '../../lib/mapQuest'
import {
  QUEST_CHROME_FOLD_MQ,
  questChromeRailsOff,
  questChromeStartsAway,
  questChromeStartsFolded,
  stepQuestChromeFold,
  stepQuestChromePlate,
} from '../../lib/questChromeFold'
import { isSupabaseConfigured } from '../../lib/supabase'
import { useQuestForm, useQuestMotionPlay } from '../../lib/useQuestForm'
import { QuestMotionButton, QuestSectionSwitch } from './MapQuestChrome'
import { MapVersionToggle } from './MapVersionToggle'
import {
  questBand,
  questCurrentIndex,
  questNodeFramed,
  questNodeProgress,
  questLabelSpan,
  questPathLayout,
  questPathSpacing,
  type QuestBandId,
  type QuestNodeProgress,
} from '../../lib/questPathLayout'
import { CommitmentFooter } from '../CommitmentBadges'
import {
  HomeworkMapBody,
  HomeworkMapInvite,
  HomeworkMapInviteButton,
  HomeworkMapProvider,
  HomeworkMapSticky,
} from '../HomeworkStudent'
import { InspectMapEntry } from '../InspectMapEntry'
import { BiKey, BiSpan } from './BilingualText'
import { F1QuestChip } from './F1QuestChip'
import { F2QuestChip } from './F2QuestChip'
import { F3QuestChip } from './F3QuestChip'
import { InScopeSlidesEntry } from './InScopeSlidesEntry'
import { F1SlidesEntry } from './F1SlidesEntry'
import { F4SlidesEntry } from './F4SlidesEntry'
import { LessonPlayer } from './LessonPlayer'
import { OfficialUnitHeader } from './OfficialFormat'
import { PathChestCelebrate, PathChestMarker } from './GoalReward'
import { QuestPathArt } from './QuestPathArt'
import { QuestTraining } from './QuestTraining'

const BAND_LABEL: Record<QuestBandId, MessageKey> = {
  garden: 'map.band.garden',
  studio: 'map.band.studio',
  classroom: 'map.band.classroom',
  frames: 'map.band.frames',
  exam: 'map.band.exam',
}

const EMPTY_UNITS: Unit[] = []

/** Stick map controls just under the platform header. A tucked header leaves the top clear. */
function usePlatformHeaderOffset() {
  useLayoutEffect(() => {
    const header = document.querySelector<HTMLElement>('[data-platform-header]')
    if (!header) return
    const apply = () => {
      const hidden = header.dataset.collapsed === 'true'
      const height = hidden ? 0 : Math.ceil(header.getBoundingClientRect().height)
      document.documentElement.style.setProperty('--platform-header-offset', `${height}px`)
    }
    apply()
    const observer = new MutationObserver(apply)
    observer.observe(header, { attributes: true, attributeFilter: ['data-collapsed'] })
    const resize = new ResizeObserver(apply)
    resize.observe(header)
    return () => {
      observer.disconnect()
      resize.disconnect()
    }
  }, [])
}

function readQuestChromeFold() {
  if (typeof window === 'undefined') {
    return { foldable: false, folded: false, away: false, railsOff: false }
  }
  const nextFoldable = window.matchMedia(QUEST_CHROME_FOLD_MQ).matches
  const y = window.scrollY
  return {
    foldable: nextFoldable,
    folded: questChromeStartsFolded(y, nextFoldable),
    away: questChromeStartsAway(y, nextFoldable),
    railsOff: questChromeRailsOff(y, nextFoldable),
  }
}

/**
 * Phone and iPad fold the pinned homework card on scroll-down.
 * The year picker is its own control above that card, so it stays out of the homework block
 * and is read before the homework title. It remains usable while the folded bar is still shown.
 * Further downward travel tucks the year picker and that bar away together.
 * A short scroll up brings both back. The parent rails leave once the card has folded.
 * Opening the card again waits out the height change, then a further downward scroll.
 * Desktop keeps the card open and keeps the rails.
 */
function useQuestChromeFold() {
  const [start] = useState(readQuestChromeFold)
  const [foldable, setFoldable] = useState(start.foldable)
  const [folded, setFolded] = useState(start.folded)
  const [away, setAway] = useState(start.away)
  const [railsOff, setRailsOff] = useState(start.railsOff)
  const foldedRef = useRef(start.folded)
  const awayRef = useRef(start.away)
  const accRef = useRef(0)
  const railsRef = useRef(start.railsOff)
  const openedAtRef = useRef(-1)
  const settleUntilRef = useRef(0)
  const lastYRef = useRef(0)

  useLayoutEffect(() => {
    const mq = window.matchMedia(QUEST_CHROME_FOLD_MQ)
    const apply = () => {
      const nextFoldable = mq.matches
      setFoldable(nextFoldable)
      if (!nextFoldable) {
        foldedRef.current = false
        awayRef.current = false
        accRef.current = 0
        railsRef.current = false
        openedAtRef.current = -1
        settleUntilRef.current = 0
        setFolded(false)
        setAway(false)
        setRailsOff(false)
        return
      }
      const y = window.scrollY
      const nextFolded = openedAtRef.current < 0 && questChromeStartsFolded(y, true)
      const nextAway = openedAtRef.current < 0 && questChromeStartsAway(y, true)
      const nextRails = questChromeRailsOff(y, true)
      foldedRef.current = nextFolded
      awayRef.current = nextAway
      railsRef.current = nextRails
      setFolded(nextFolded)
      setAway(nextAway)
      setRailsOff(nextRails)
    }
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [])

  useEffect(() => {
    if (!foldable) return
    lastYRef.current = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      const delta = y - lastYRef.current
      const now = performance.now()
      const foldedNext = stepQuestChromeFold({
        scrollY: y,
        delta,
        folded: foldedRef.current,
        foldable: true,
        openedAt: openedAtRef.current,
        now,
        settleUntil: settleUntilRef.current,
      })
      const plateNext = stepQuestChromePlate({
        scrollY: y,
        delta,
        folded: foldedNext.folded,
        foldable: true,
        away: awayRef.current,
        acc: accRef.current,
        now,
        settleUntil: settleUntilRef.current,
      })
      lastYRef.current = y
      if (foldedNext.folded !== foldedRef.current) {
        foldedRef.current = foldedNext.folded
        if (foldedNext.folded) openedAtRef.current = -1
        setFolded(foldedNext.folded)
      }
      accRef.current = plateNext.acc
      if (plateNext.away !== awayRef.current) {
        awayRef.current = plateNext.away
        setAway(plateNext.away)
      }
      const railsNext = questChromeRailsOff(y, true)
      if (railsNext !== railsRef.current) {
        railsRef.current = railsNext
        setRailsOff(railsNext)
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [foldable])

  const expand = useCallback(() => {
    openedAtRef.current = Number.POSITIVE_INFINITY
    settleUntilRef.current = performance.now() + 400
    foldedRef.current = false
    awayRef.current = false
    accRef.current = 0
    setFolded(false)
    setAway(false)
    requestAnimationFrame(() => {
      openedAtRef.current = Math.max(0, window.scrollY)
    })
  }, [])

  const collapse = useCallback(() => {
    openedAtRef.current = -1
    settleUntilRef.current = 0
    foldedRef.current = true
    awayRef.current = false
    accRef.current = 0
    setFolded(true)
    setAway(false)
  }, [])

  return {
    folded: foldable && folded,
    away: foldable && away,
    railsOff: foldable && railsOff,
    foldable,
    expand,
    collapse,
  }
}

export function MapQuest({ art = EMPTY_UNITS, media = EMPTY_UNITS }: { art?: Unit[]; media?: Unit[] }) {
  const { locale, t, bilingual, zhSide } = useT()
  const { state, awardOnce } = useGame()
  const { settings } = useSen()
  const teacherPresentation = useTeacherPresentation()
  usePlatformHeaderOffset()
  const { folded, away, railsOff, foldable, expand, collapse } = useQuestChromeFold()
  const pathRef = useRef<HTMLDivElement>(null)
  const [pathWidth, setPathWidth] = useState(360)
  const [form, choose] = useQuestForm()
  const motion = useQuestMotionPlay()
  const [openUnitId, setOpenUnitId] = useState<string | null>(null)
  const [lessonId, setLessonId] = useState<string | null>(null)
  const [chestPhase, setChestPhase] = useState<'offer' | 'open' | 'skip'>('offer')
  useLayoutEffect(() => {
    const el = pathRef.current
    if (!el) return
    const read = () => {
      const next = el.clientWidth || 360
      setPathWidth((prev) => (Math.abs(prev - next) < 2 ? prev : next))
    }
    read()
    const observer = new ResizeObserver(read)
    observer.observe(el)
    return () => observer.disconnect()
  }, [form, bilingual, openUnitId])
  const [seenForm, setSeenForm] = useState(form)
  if (seenForm !== form) {
    setSeenForm(form)
    setOpenUnitId(null)
    setLessonId(null)
    setChestPhase('offer')
  }
  const chrome = QUEST_CHROME[locale]
  const yearUnits = form === 's1' ? getF1Units() : form === 's2' ? getF2Units() : form === 's3' ? getF3Units() : form === 's5' ? getF5Units() : form === 's6' ? getF6Units() : getF4Units()
  const openYear = yearUnits.find((unit) => unit.id === openUnitId)
  const openLesson = openYear?.nodes.find((node) => node.id === lessonId) ?? null
  const spacing = questPathSpacing(pathWidth, bilingual)
  const stageWidth = Math.max(360, pathWidth)
  const phoneTail = pathWidth < 768 ? 96 : 0
  const layout = questPathLayout(yearUnits.length, spacing.gap, spacing.bottom + phoneTail, stageWidth)
  const labelSpan = questLabelSpan(layout.width)
  const currentIndex = questCurrentIndex(0, yearUnits.length)
  const chestAfter = midPathChestAfter(yearUnits.length)
  const chestAnchor = chestAfter == null ? null : (yearUnits[chestAfter] ?? null)
  const chestReady =
    chestAnchor != null &&
    unitGoalsDone(
      chestAnchor.nodes.map((node) => node.id),
      (id) => Boolean(state.nodes[id]?.completed),
    )
  const chestFace = pathChestCopy()
  const chestFrom = chestAfter == null ? undefined : layout.points[chestAfter]
  const chestTo = chestAfter == null ? undefined : layout.points[chestAfter + 1]
  const chestPoint = chestFrom && chestTo ? midPathChestPoint(chestFrom, chestTo) : null
  const bands = Array.from({ length: yearUnits.length }, (_, index) => {
    const id = questBand(index)
    return { id, label: t(BAND_LABEL[id]) }
  })

  function chooseForm(next: QuestFormId) {
    choose(next)
    setOpenUnitId(null)
    setLessonId(null)
  }

  function openQuestLesson(id: string | null) {
    if (!id) {
      stopGestureAutoRead()
      setLessonId(null)
      return
    }
    try {
      const lesson = openYear?.nodes.find((node) => node.id === id)
      if (lesson) {
        const readingEasy = settings.dyslexia || (teacherPresentation ?? loadPresentation()) === 'easy'
        const opening = openingCardSpeech({
          lessonId: lesson.id,
          cards: lesson.cards,
          questionCount: lesson.questions.length,
          media: isCommunityCaseLesson(lesson.id),
          readingEasy,
          bilingual,
          sep: speechSeparator(getLocale()),
          alt: (text) => englishAlt(zhSide, text),
        })
        if (opening) {
          beginGestureAutoRead(
            { auto: settings.readAloud, key: opening.key, text: opening.text },
            speakDuringGesture,
          )
        }
      }
    } catch {
      /* a speech failure still opens the card */
    }
    setLessonId(id)
  }

  return (
    <>
    <HomeworkMapProvider>
    <section
      data-quest-map
      data-quest-form={form}
      data-quest-motion={motion ? 'on' : 'off'}
      data-quest-rails={railsOff ? 'off' : 'on'}
      className={`relative border-2 bg-white px-3 sm:px-4 ${
        railsOff ? 'rounded-none border-transparent' : 'rounded-[1.75rem] border-[#0D9488]'
      }`}
    >
      <div
        data-quest-sticky="controls"
        data-quest-plate={away ? 'away' : 'shown'}
        data-soft-motion="off"
        inert={away || undefined}
        aria-hidden={away || undefined}
        className="quest-map-sticky -mx-3 flex shrink-0 flex-col gap-2 px-3 pt-2.5 pb-2 sm:-mx-4 sm:px-4"
      >
        <div data-quest-grade-plate className="rounded-2xl border-2 border-[#0D9488] bg-[#FFF9E9] px-3 py-2.5">
          <QuestSectionSwitch form={form} onChoose={chooseForm} />
          <F1QuestChip form={form} onChoose={chooseForm} />
          <F2QuestChip form={form} onChoose={chooseForm} />
          <F3QuestChip form={form} onChoose={chooseForm} />
        </div>
        <div
          data-quest-chrome={folded ? 'folded' : 'open'}
          className={`rounded-2xl border-2 border-[#0D9488] bg-[#FFF9E9] px-3 ${
            folded ? 'py-1.5' : 'pt-2.5 pb-3'
          }`}
        >
          {folded ? (
            <button
              type="button"
              data-quest-chrome-toggle="expand"
              aria-expanded={false}
              onClick={expand}
              className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl py-1 text-left text-base font-bold text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
            >
              <span className="min-w-0 flex-1">
                <BiKey name="hw.student.title" />
              </span>
              <ChevronDown className="h-5 w-5 shrink-0 text-[#0D9488]" aria-hidden />
            </button>
          ) : (
            <>
              {foldable ? (
                <div className="flex items-start gap-1">
                  <div className="min-w-0 flex-1">
                    <HomeworkMapSticky />
                  </div>
                  <button
                    type="button"
                    data-quest-chrome-toggle="collapse"
                    aria-expanded={true}
                    onClick={collapse}
                    className="mt-0.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#0D9488] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
                  >
                    <span className="sr-only">{t('hw.student.title')}</span>
                    <ChevronUp className="h-5 w-5" aria-hidden />
                  </button>
                </div>
              ) : (
                <HomeworkMapSticky />
              )}
              <HomeworkMapInviteButton />
              <MapVersionToggle mapOne bar />
              <div className="mt-2 flex flex-wrap justify-end">
                <QuestMotionButton />
              </div>
            </>
          )}
        </div>
      </div>
      <div data-quest-under className="quest-map-under">
        <div data-quest-bottom-clearance className="pb-32">
        <HomeworkMapBody />
        <HomeworkMapInvite />
        {form === 's4' && !openYear ? (
          <div className="mt-3 space-y-3">
            <F4SlidesEntry />
            <InScopeSlidesEntry unitIds={F4_IN_SCOPE_SLIDE_IDS} />
          </div>
        ) : null}
        {form === 's1' && !openYear ? (
          <div className="mt-3">
            <F1SlidesEntry />
          </div>
        ) : null}
        {form === 's2' && !openYear ? (
          <div className="mt-3">
            <InScopeSlidesEntry unitIds={F2_SLIDE_IDS} />
          </div>
        ) : null}
        {form === 's3' && !openYear ? (
          <div className="mt-3">
            <InScopeSlidesEntry unitIds={F3_SLIDE_IDS} />
          </div>
        ) : null}
        {form === 's5' && !openYear ? (
          <div className="mt-3">
            <InScopeSlidesEntry unitIds={F5_SLIDE_IDS} />
          </div>
        ) : null}
        {form === 's6' && !openYear ? (
          <div className="mt-3">
            <InScopeSlidesEntry unitIds={F6_SLIDE_IDS} />
          </div>
        ) : null}
        {openYear ? (
          <F4UnitPanel
            unit={openYear}
            lessonId={lessonId}
            art={art}
            media={media}
            backLabel={chrome.back}
            onBack={() => {
              setOpenUnitId(null)
              setLessonId(null)
            }}
            onLesson={openQuestLesson}
          />
        ) : (
          <>
          <div
            ref={pathRef}
            data-quest-path="illustrated"
            data-quest-entry="path"
            data-quest-xp="static"
            data-quest-gap={spacing.gap}
            data-quest-path-width={pathWidth}
            data-quest-bilingual={bilingual ? 'on' : 'off'}
            className="relative mt-2 w-full"
          >
            <QuestPathArt layout={layout} bands={bands} motion={motion} />
            <ol className="absolute inset-0 m-0 list-none p-0">
              {yearUnits.map((unit, index) => {
                const point = layout.points[index]
                const progress = questNodeProgress(index, currentIndex)
                if (!point) return null
                return (
                  <li
                    key={unit.id}
                    className="absolute text-center"
                    style={{
                      left: `calc(${(point.x / layout.width) * 100}% - ${labelSpan * 50}%)`,
                      top: `calc(${(point.y / layout.height) * 100}% - 1.5rem)`,
                      width: `${labelSpan * 100}%`,
                      minWidth: 0,
                      maxWidth: '78%',
                    }}
                  >
                    <PathNode
                      unitId={unit.id}
                      cover={unit.coverImage}
                      progress={progress}
                      framed={questNodeFramed(index)}
                      motion={motion}
                      label={unit.title}
                      onOpen={() => {
                        setLessonId(null)
                        setOpenUnitId(unit.id)
                      }}
                    />
                  </li>
                )
              })}
              {chestPoint ? (
                <li
                  data-path-chest-at={chestAfter ?? undefined}
                  className="pointer-events-none absolute text-center"
                  style={{
                    left: `${(chestPoint.x / layout.width) * 100}%`,
                    top: `${(chestPoint.y / layout.height) * 100}%`,
                    width: '7.5rem',
                    transform: 'translate(-50%, -45%)',
                  }}
                >
                  <PathChestMarker ready={chestReady} name={chestFace.name} status={chestFace.status} />
                </li>
              ) : null}
            </ol>
            {chestReady && chestPhase !== 'skip' && chestPoint ? (
              <div
                className="absolute z-20 px-2"
                style={{
                  left: '50%',
                  top: `${(chestPoint.y / layout.height) * 100}%`,
                  width: 'min(100% - 1rem, 28rem)',
                  transform: 'translate(-50%, 4.5rem)',
                }}
              >
                <PathChestCelebrate
                  opened={chestPhase === 'open'}
                  onOpen={() => {
                    if (chestAnchor) {
                      awardOnce(pathChestAwardKey(chestAnchor.id), OTTER_CHEST_XP, t('mascot.chest.reward'), 'lesson')
                    }
                    setChestPhase('open')
                  }}
                  onSkip={() => setChestPhase('skip')}
                />
              </div>
            ) : null}
          </div>
        </>
        )}
        <div data-quest-follow className="mt-4 space-y-3">
          {form === 's1' || form === 's2' || form === 's3' ? null : <InspectMapEntry grade={form === 's5' ? 'f5' : form === 's6' ? 'f6' : 'f4'} />}
        </div>
        <CommitmentFooter dataLine={t(isSupabaseConfigured ? 'app.footer.live' : 'app.footer.mock')} />
        </div>
      </div>
    </section>
    </HomeworkMapProvider>
    {typeof document === 'undefined'
      ? null
      : createPortal(
          <div data-quest-lesson-host>
            {openLesson ? (
              <LessonPlayer
                lesson={openLesson}
                kind="lesson"
                goalStar
                exitLabel={chrome.back}
                onExit={() => setLessonId(null)}
              />
            ) : null}
          </div>,
          document.body,
        )}
    </>
  )
}

function PathNode({
  unitId,
  cover,
  progress,
  framed,
  motion,
  label,
  onOpen,
}: {
  unitId: string
  cover?: string
  progress: QuestNodeProgress
  framed: boolean
  motion: boolean
  label: string
  onOpen: () => void
}) {
  const moves = questXpMoves()
  const current = progress === 'current'
  const done = progress === 'done'
  const locked = progress === 'locked'
  return (
    <button
      type="button"
      data-quest-node={unitId}
      data-quest-active={current ? 'true' : 'false'}
      data-quest-progress={progress}
      data-quest-state={framed ? 'checkpoint' : progress}
      data-quest-shape={framed ? 'frame' : 'ring'}
      data-unit-image={cover ? 'cover' : 'empty'}
      aria-current={current ? 'step' : undefined}
      onClick={onOpen}
      className="flex w-full flex-col items-center bg-transparent"
    >
      <span className="relative flex h-16 w-16 items-center justify-center">
        {motion ? <QuestNodeRings moves={moves} /> : null}
        {current && !motion ? <QuestCurrentMark moves={moves} /> : null}
        <span
          className={`relative h-12 w-12 overflow-hidden rounded-full border-2 bg-[#FFF9E9] ${
            locked ? 'border-[#0D9488]/45 opacity-80' : 'border-[#0D9488]'
          }`}
        >
          {cover ? <img src={cover} alt="" className="h-full w-full object-cover" /> : null}
          {done ? (
            <span className="absolute right-0 bottom-0 flex h-5 w-5 items-center justify-center rounded-full bg-white ring-1 ring-[#0D9488]">
              <Check className="h-3.5 w-3.5 text-[#0D9488]" strokeWidth={2.6} aria-hidden />
            </span>
          ) : null}
        </span>
      </span>
      <span className="quest-label mt-1 block w-full rounded-xl bg-white/95 px-2 py-1 text-center text-xs font-bold leading-snug text-slate-900 shadow-sm ring-1 ring-[#d7efe9]">
        <BiSpan text={label} keepWords />
      </span>
    </button>
  )
}

/** Same concentric rings on every title button once path motion is already on. */
function QuestNodeRings({ moves }: { moves: boolean }) {
  return (
    <>
      <span className="quest-ring-pulse absolute h-16 w-16 rounded-full border-2 border-[#0D9488]" aria-hidden />
      <span
        data-quest-xp="static"
        data-quest-rings="on"
        data-quest-xp-moves={moves ? 'on' : 'off'}
        className="absolute h-[4.6rem] w-[4.6rem] rounded-full border-2 border-[#0D9488]"
        aria-hidden
      />
      <span className="absolute h-14 w-14 rounded-full border-2 border-[#0D9488]" aria-hidden />
    </>
  )
}

/** Already-live current step: a still pointer, with no pulsing rings. */
function QuestCurrentMark({ moves }: { moves: boolean }) {
  return (
    <span
      data-quest-mark="static"
      data-quest-xp="static"
      data-quest-xp-moves={moves ? 'on' : 'off'}
      className="quest-current-mark pointer-events-none absolute -top-2 left-1/2 z-[1] -translate-x-1/2"
      aria-hidden
    >
      <svg width="16" height="12" viewBox="0 0 16 12">
        <path d="M8 12 L1 1.2 H15 Z" fill="#0D9488" />
      </svg>
    </span>
  )
}

function F4UnitPanel({
  unit,
  lessonId,
  art,
  media,
  backLabel,
  onBack,
  onLesson,
}: {
  unit: Unit
  lessonId: string | null
  art: Unit[]
  media: Unit[]
  backLabel: string
  onBack: () => void
  onLesson: (id: string | null) => void
}) {
  return (
    <div data-quest-unit={unit.id} className="mt-4 w-full max-w-none">
      <button type="button" onClick={onBack} className="text-sm font-semibold text-[#0D9488]">
        {backLabel}
      </button>
      <h2 className="quest-label mt-3 text-xl font-bold text-slate-900">
        <BiSpan text={unit.title} keepWords />
      </h2>
      <OfficialUnitHeader unitId={unit.id} />
      <ul className="mt-4 space-y-2">
        {unit.nodes.map((node) => {
          const shown = node.id === lessonId
          return (
            <li key={node.id} data-f4-lesson={node.id} className="rounded-2xl bg-[#FFF9E9] px-3 py-2 ring-1 ring-[#b7e4df]">
              <button
                type="button"
                aria-expanded={shown}
                onClick={() => onLesson(shown ? null : node.id)}
                className="quest-label block w-full min-w-0 text-left text-sm font-bold text-slate-900"
              >
                <BiSpan text={node.title} keepWords />
              </button>
            </li>
          )
        })}
      </ul>
      {unit.id === 'F4-U1-ORIENT' ? (
        <div className="mt-5">
          <QuestTraining art={art} media={media} />
        </div>
      ) : null}
    </div>
  )
}
