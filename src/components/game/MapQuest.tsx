import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Check } from 'lucide-react'
import { useGame } from '../../context/GameContext'
import { useSen } from '../../context/SenContext'
import { OTTER_CHEST_XP } from '../../game/otterMascot'
import { isCommunityCaseLesson } from '../../game/communityCases'
import { emptyQuestCover, pathSideFrame } from '../../content/unitVisuals'
import { coverForStudent } from '../../game/issuedPackImage'
import { MAP_ICONS, mapNodeFace } from '../../game/mapIcons'
import { SOFT_EVENTS } from '../../game/softMotion'
import { getF1Units } from '../../game/f1Demo'
import { getF2Units } from '../../game/f2Demo'
import { getF3Units } from '../../game/f3Demo'
import { getF4Units } from '../../game/f4Demo'
import { getF5Units } from '../../game/f5Demo'
import { getF6Units } from '../../game/f6Demo'
import type { Unit } from '../../game/types'
import { getLocale, useT } from '../../i18n'
import { englishAlt } from '../../lib/bilingualCatalog'
import { beginGestureAutoRead, stopGestureAutoRead } from '../../lib/gestureAutoRead'
import { openingCardSpeech, speechSeparator } from '../../lib/lessonStepReading'
import { loadPresentation, useTeacherPresentation } from '../../lib/lessonPresentation'
import { speakDuringGesture } from '../../lib/useSpeech'
import { midPathChestAfter, pathChestAwardKey, unitGoalsDone } from '../../lib/goalReward'
import { pathChestCopy, QUEST_CHROME, questXpMoves } from '../../lib/mapQuest'
import {
  QUEST_CHROME_FOLD_MQ,
  questChromeRailsOff,
  questChromeStartsAway,
  questChromeStartsFolded,
  stepQuestChromeFold,
  stepQuestChromePlate,
} from '../../lib/questChromeFold'
import { isSupabaseConfigured } from '../../lib/supabase'
import { useMapPathAdvance } from '../../lib/useMapPathAdvance'
import { useQuestForm, useQuestMotion, useQuestMotionPlay } from '../../lib/useQuestForm'
import { QuestMotionButton } from './MapQuestChrome'
import { MapVersionToggle } from './MapVersionToggle'
import {
  questCurrentIndex,
  questNodeFramed,
  questNodeProgress,
  questLabelSpan,
  questPathLayout,
  questPathSpacing,
  withPathChestLane,
  type QuestNodeProgress,
} from '../../lib/questPathLayout'
import { CommitmentFooter } from '../CommitmentBadges'
import { InspectMapEntry } from '../InspectMapEntry'
import { ClassroomSlidesFold } from './ClassroomSlidesFold'
import { BiSpan } from './BilingualText'
import { LessonPlayer } from './LessonPlayer'
import { OfficialUnitHeader } from './OfficialFormat'
import { PathChestCelebrate, PathChestMarker } from './GoalReward'
import { MapPresence } from './MapPresence'
import { QuestPathArt } from './QuestPathArt'
import { QuestTraining } from './QuestTraining'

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
 * Phone and iPad tuck the sticky map-version bar on scroll-down.
 * The year control stays on the platform header. The slides fold is separate.
 * Further downward travel tucks that bar away. A short scroll up brings it back.
 * Desktop keeps the bar open and keeps the rails.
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
  const { away, railsOff } = useQuestChromeFold()
  const pathRef = useRef<HTMLDivElement>(null)
  const [pathWidth, setPathWidth] = useState(360)
  const [form] = useQuestForm()
  const motion = useQuestMotionPlay()
  const [questMotionPref] = useQuestMotion()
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
  const baseLayout = questPathLayout(yearUnits.length, spacing.gap, spacing.bottom + phoneTail, stageWidth)
  const currentIndex = questCurrentIndex(0, yearUnits.length)
  const advancing = useMapPathAdvance(
    yearUnits[currentIndex]?.id ?? null,
    yearUnits.map((unit) => unit.id),
  )
  const chestAfter = midPathChestAfter(yearUnits.length)
  const chestAnchor = chestAfter == null ? null : (yearUnits[chestAfter] ?? null)
  const chestReady =
    chestAnchor != null &&
    unitGoalsDone(
      chestAnchor.nodes.map((node) => node.id),
      (id) => Boolean(state.nodes[id]?.completed),
    )
  const chestFace = pathChestCopy()
  const chestLane = withPathChestLane(baseLayout, chestAfter, chestReady && chestPhase !== 'skip')
  const layout = chestLane.layout
  const labelSpan = questLabelSpan(layout.width)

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
    <section
      data-quest-map
      data-quest-form={form}
      data-quest-motion={motion ? 'on' : 'off'}
      data-quest-rails={railsOff ? 'off' : 'on'}
      className={`relative border-2 bg-white px-3 sm:px-4 ${
        railsOff ? 'rounded-none border-transparent' : 'rounded-[1.75rem] border-[#0D9488]'
      }`}
    >
      {openUnitId === null ? (
        <>
          <div className="pt-2.5">
            <ClassroomSlidesFold form={form} unitIds={yearUnits.map((unit) => unit.id)} />
          </div>
          <div
            data-quest-sticky="controls"
            data-quest-plate={away ? 'away' : 'shown'}
            data-quest-chrome="open"
            data-soft-motion={motion ? 'on' : 'off'}
            inert={away || undefined}
            aria-hidden={away || undefined}
            className="quest-map-sticky relative z-0 -mx-3 flex flex-col gap-2 px-3 pt-2.5 pb-2 sm:-mx-4 sm:px-4"
          >
            <MapVersionToggle mapOne bar />
            <div className="flex flex-wrap justify-end">
              <QuestMotionButton />
            </div>
          </div>
        </>
      ) : null}
      <div data-quest-under className="quest-map-under">
        <div data-quest-bottom-clearance className="pb-32">
        {openYear ? (
          <F4UnitPanel
            unit={openYear}
            lessonId={lessonId}
            art={art}
            media={media}
            backLabel={chrome.back}
            motion={motion}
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
            <QuestPathArt layout={layout} frames={yearUnits.map((unit) => pathSideFrame(unit.id))} />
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
                      key={unit.id}
                      unitId={unit.id}
                      progress={progress}
                      framed={questNodeFramed(index)}
                      motion={motion}
                      label={unit.title}
                      coverImage={coverForStudent(unit).coverImage ?? emptyQuestCover(unit.id)}
                      onOpen={() => {
                        setLessonId(null)
                        setOpenUnitId(unit.id)
                      }}
                      mascot={
                        progress === 'current' ? (
                          <div
                            className={`pointer-events-none absolute top-1/2 z-[3] w-10 -translate-y-1/2 ${index % 2 === 0 ? '-left-12' : '-right-12'}`}
                          >
                            <MapPresence advancing={advancing} questMotionPref={questMotionPref} compact />
                          </div>
                        ) : null
                      }
                    />
                  </li>
                )
              })}
              {chestLane.marker ? (
                <li
                  data-path-chest-at={chestAfter ?? undefined}
                  data-path-chest-lane="clear"
                  className="pointer-events-none absolute text-center"
                  style={{
                    left: `${(chestLane.marker.x / layout.width) * 100}%`,
                    top: `${(chestLane.marker.y / layout.height) * 100}%`,
                    width: `${(chestLane.marker.w / layout.width) * 100}%`,
                  }}
                >
                  <PathChestMarker ready={chestReady} play={motion} name={chestFace.name} status={chestFace.status} />
                </li>
              ) : null}
            </ol>
            {chestLane.celebrate ? (
              <div
                className="absolute z-10"
                data-path-chest-celebrate-lane="clear"
                style={{
                  left: `${(chestLane.celebrate.x / layout.width) * 100}%`,
                  top: `${(chestLane.celebrate.y / layout.height) * 100}%`,
                  width: `${(chestLane.celebrate.w / layout.width) * 100}%`,
                }}
              >
                <PathChestCelebrate
                  play={motion}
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
          {form === 's1' || form === 's2' || form === 's3' ? null : (
            <InspectMapEntry grade={form === 's5' ? 'f5' : form === 's6' ? 'f6' : 'f4'} />
          )}
        </div>
        <CommitmentFooter dataLine={t(isSupabaseConfigured ? 'app.footer.live' : 'app.footer.mock')} />
        </div>
      </div>
    </section>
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
  progress,
  framed,
  motion,
  label,
  coverImage,
  onOpen,
  mascot,
}: {
  unitId: string
  progress: QuestNodeProgress
  framed: boolean
  motion: boolean
  label: string
  coverImage?: string
  onOpen: () => void
  mascot?: ReactNode
}) {
  const moves = questXpMoves()
  const current = progress === 'current'
  const done = progress === 'done'
  const locked = progress === 'locked'
  const [brokenUnitSrc, setBrokenUnitSrc] = useState('')
  const [rejecting, setRejecting] = useState(false)
  const rejectTimer = useRef<number | null>(null)
  useEffect(() => {
    return () => {
      if (rejectTimer.current != null) window.clearTimeout(rejectTimer.current)
    }
  }, [])
  const src = coverImage?.trim() ?? ''
  const unitSrcKey = `${unitId}:${src}`
  const showCover = src.length > 0 && brokenUnitSrc !== unitSrcKey
  const face = mapNodeFace(progress, showCover)
  function press() {
    if (!locked || !motion) {
      onOpen()
      return
    }
    setRejecting(true)
    if (rejectTimer.current != null) window.clearTimeout(rejectTimer.current)
    rejectTimer.current = window.setTimeout(() => {
      rejectTimer.current = null
      setRejecting(false)
      onOpen()
    }, SOFT_EVENTS.stepAdvance.ms)
  }
  return (
    <button
      type="button"
      data-quest-node={unitId}
      data-quest-active={current ? 'true' : 'false'}
      data-quest-progress={progress}
      data-quest-state={framed ? 'checkpoint' : progress}
      data-quest-shape={framed ? 'frame' : 'ring'}
      data-unit-image={showCover ? 'cover' : 'empty'}
      aria-current={current ? 'step' : undefined}
      onClick={press}
      className={`flex w-full flex-col items-center bg-transparent${motion ? ' quest-puck-press' : ''}${rejecting ? ' quest-lock-nudge' : ''}`}
    >
      <span className="relative flex h-16 w-16 items-center justify-center">
        {mascot}
        {current ? <QuestStillRing moves={moves} /> : null}
        {motion && current ? <QuestNodeRings moves={moves} /> : null}
        {current ? <QuestCurrentMark moves={moves} bob={motion} /> : null}
        {framed ? (
          <span
            data-quest-lip={locked ? 'locked' : 'solid'}
            className={`quest-puck relative h-12 w-12 overflow-hidden rounded-full border-2 bg-[#FFF9E9] ${
              locked ? 'border-[#0D9488]/45 opacity-80' : 'border-[#0D9488]'
            }`}
          >
            {showCover ? (
              <img
                key={unitSrcKey}
                src={src}
                alt=""
                decoding="async"
                className="h-full w-full object-cover"
                onError={(e) => {
                  if (e.currentTarget.naturalWidth === 0) {
                    setBrokenUnitSrc(unitSrcKey)
                  }
                }}
              />
            ) : null}
            {done ? (
              <span className="absolute right-0 bottom-0 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-white ring-1 ring-[#0D9488]">
                <Check className="h-3.5 w-3.5 text-[#0D9488]" strokeWidth={2.6} aria-hidden />
              </span>
            ) : null}
          </span>
        ) : (
          <span data-quest-lip={locked ? 'locked' : 'solid'} data-quest-face="icon" className="quest-puck relative h-16 w-16 rounded-full">
            <img src={face} alt="" decoding="async" className={`h-full w-full object-contain${done && !showCover && motion ? ' quest-check-pop' : ''}`} />
            {showCover ? (
              <img
                key={unitSrcKey}
                src={src}
                alt=""
                decoding="async"
                className="absolute top-1/2 left-1/2 h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full object-cover ring-[3px] ring-white"
                onError={(e) => {
                  if (e.currentTarget.naturalWidth === 0) {
                    setBrokenUnitSrc(unitSrcKey)
                  }
                }}
              />
            ) : null}
            {locked && showCover ? (
              <img src={MAP_ICONS.iconLock} alt="" decoding="async" className="absolute right-0 bottom-0 h-6 w-6 object-contain" />
            ) : null}
            {done && showCover ? (
              <img
                src={MAP_ICONS.iconCheckmark}
                alt=""
                decoding="async"
                className={`absolute right-0 bottom-0 h-6 w-6 object-contain${motion ? ' quest-check-pop' : ''}`}
              />
            ) : null}
          </span>
        )}
      </span>
      <span className="quest-label mt-2 block w-full rounded-xl border-2 border-[#0F766E]/20 border-b-4 border-b-[#0F766E] bg-white px-2 py-1 text-center text-xs font-bold leading-snug text-slate-900">
        <BiSpan text={label} keepWords />
      </span>
    </button>
  )
}

/** Steady halo on the current node. It stays up when path motion is off. */
function QuestStillRing({ moves }: { moves: boolean }) {
  return (
    <span
      data-quest-xp="static"
      data-quest-rings="on"
      data-quest-xp-moves={moves ? 'on' : 'off'}
      className="pointer-events-none absolute h-[4.9rem] w-[4.9rem] rounded-full border-[3px] border-[#0D9488] shadow-[0_0_0_3px_#FFF9E9,0_0_0_7px_rgba(13,148,136,0.28)]"
      aria-hidden
    />
  )
}

/** Concentric rings on the current node once path motion is already on. */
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

/** Current step pointer. Still when motion is off. One short bob when motion is on. */
function QuestCurrentMark({ moves, bob }: { moves: boolean; bob: boolean }) {
  return (
    <span
      data-quest-mark={bob ? 'bob' : 'static'}
      data-quest-xp="static"
      data-quest-xp-moves={moves ? 'on' : 'off'}
      className="quest-current-mark pointer-events-none absolute -top-5 left-1/2 z-[2] -translate-x-1/2"
      aria-hidden
    >
      <svg width="28" height="22" viewBox="0 0 28 22">
        <path d="M14 20.2 1.4 2.2h25.2Z" fill="#FFF9E9" stroke="#0F766E" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M14 16.4 5.2 4.2h17.6Z" fill="#0D9488" />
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
  motion,
  onBack,
  onLesson,
}: {
  unit: Unit
  lessonId: string | null
  art: Unit[]
  media: Unit[]
  backLabel: string
  motion: boolean
  onBack: () => void
  onLesson: (id: string | null) => void
}) {
  return (
    <div data-quest-unit={unit.id} className={`mt-1 w-full max-w-none${motion ? ' quest-panel-in' : ''}`}>
      <button type="button" onClick={onBack} className="text-sm font-semibold text-[#0D9488]">
        {backLabel}
      </button>
      <h2 className="quest-label mt-3 text-xl font-bold text-slate-900">
        <BiSpan text={unit.title} keepWords />
      </h2>
      <OfficialUnitHeader unitId={unit.id} />
      <ul className="mt-4 space-y-2" data-quest-lessons={motion ? 'on' : 'off'}>
        {unit.nodes.map((node, index) => {
          const shown = node.id === lessonId
          return (
            <li
              key={node.id}
              data-f4-lesson={node.id}
              className={`rounded-2xl border-2 border-[#0D9488]/30 border-b-4 border-b-[#0D9488] bg-[#FFF9E9] px-3 py-2${motion ? ' quest-row-in' : ''}`}
              style={motion ? { animationDelay: `${index * 30}ms` } : undefined}
            >
              <button
                type="button"
                aria-expanded={shown}
                onClick={() => onLesson(shown ? null : node.id)}
                className="quest-label flex w-full min-w-0 items-center gap-2 text-left text-sm font-bold text-slate-900"
              >
                <span className="min-w-0 flex-1">
                  <BiSpan text={node.title} keepWords />
                </span>
                <img
                  src={MAP_ICONS.arrowSmall}
                  alt=""
                  width={24}
                  height={24}
                  decoding="async"
                  className={`h-8 w-8 shrink-0 object-contain${motion ? ' quest-arrow-nudge' : ''}`}
                />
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
