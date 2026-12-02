import { createContext, useCallback, useContext, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { getLocale, HTML_LANG, t, useT, type MessageKey } from '../i18n'
import {
  DEMO_ASSIGN_ID,
  F5_DEMO_ASSIGN_ID,
  LEARNING_WORKSHEET_ASSIGN_ID,
  assignmentsForClass,
  assignmentsForMapForm,
  useAssignList,
  visibleAssignment,
  type MapHomeworkForm,
  type StaffAssignment,
} from '../lib/assignList'
import { F4CommunityClassroom, F4CommunityInteractiveCard } from './game/F4CommunityInteractive'
import { useQuestForm } from '../lib/useQuestForm'
import { learningWorksheetAssignment, withLearningWorksheet } from '../game/learningWorksheet'
import { LearningWorksheetFile } from './game/LearningWorksheetFile'
import { joinRealClassroom, submitJoinedHomework, useJoinedClassroom, type InviteRoom } from '../lib/classInvite'
import { BiKey } from './game/BilingualText'
import {
  F5_INSTRUCTIONS_DOWNLOAD_NAME,
  homeworkInstructionsHtml,
  worksheetDownloadFor,
  worksheetLessonOf,
} from '../game/lessonWorksheet'
import { DEMO_CLASS_ID } from '../lib/classList'
import {
  HW_LEARNER_ID,
  homeworkFileError,
  homeworkSubmissionId,
  rememberHomeworkFile,
  submitHomework,
  useHomeworkSubmissions,
} from '../lib/homeworkSubmit'

function ClassInviteJoin({ showMapEntry = true }: { showMapEntry?: boolean } = {}) {
  const { t } = useT()
  const [code, setCode] = useState('')
  const [pending, setPending] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const titleId = 'class-student-invite-title'
  const normalized = code.toUpperCase().replace(/[^ABCDEFGHJKLMNPQRSTUVWXYZ23456789]/g, '').slice(0, 6)

  async function join(event: FormEvent) {
    event.preventDefault()
    if (normalized.length !== 6 || pending) return
    setPending(true)
    const room = await joinRealClassroom(normalized)
    setPending(false)
    setInvalid(room == null)
    if (room) setCode('')
  }

  return (
    <section aria-labelledby={titleId} data-testid="class-student-invite" data-soft-motion="off" className="space-y-3">
      <div>
        <h2 id={titleId} className="text-xl font-bold text-slate-900">
          {t('class.student.inviteTitle')}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">{t('class.student.inviteIntro')}</p>
      </div>
      <form onSubmit={join} className="rounded-3xl border-2 border-[#0D9488] bg-white p-4">
        <label htmlFor="class-student-code" className="block text-sm font-semibold text-slate-700">
          {t('class.staff.inviteCode')}
        </label>
        <input
          id="class-student-code"
          data-testid="class-student-code"
          value={code}
          placeholder={t('class.student.invitePlaceholder')}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={invalid}
          maxLength={12}
          onChange={(event) => {
            setInvalid(false)
            setCode(event.target.value.toUpperCase())
          }}
          className="mt-2 w-full rounded-xl border border-[#0D9488]/40 px-3 py-2 text-lg font-semibold tracking-wide text-slate-900 placeholder:text-base placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30"
        />
        <button
          type="submit"
          data-testid="class-student-join"
          disabled={pending || normalized.length !== 6}
          className="mt-3 whitespace-nowrap rounded-full bg-[#0D9488] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
        >
          {t('class.student.joinWithCode')}
        </button>
      </form>
      <div className="rounded-3xl border border-[#0D9488]/30 bg-[#F6E7C1] px-4 py-3">
        <p className="text-sm leading-relaxed text-slate-700">{t('class.student.inviteIntro')}</p>
        {showMapEntry ? <p className="mt-2 text-sm leading-relaxed text-slate-700">{t('hw.student.mapEntry')}</p> : null}
      </div>
    </section>
  )
}

type HomeworkMapOpen = {
  joined: InviteRoom | null
  shown: boolean
  toggle: () => void
  inviteOpen: boolean
  toggleInvite: () => void
}

const HomeworkMapOpenContext = createContext<HomeworkMapOpen | null>(null)

function useHomeworkMapOpen(): HomeworkMapOpen {
  const value = useContext(HomeworkMapOpenContext)
  if (!value) throw new Error('Homework map entry is outside its provider')
  return value
}

/** Shares the homework open state between the sticky title and the list above the path. */
export function HomeworkMapProvider({ children }: { children: ReactNode }) {
  const joined = useJoinedClassroom()
  const [open, setOpen] = useState(false)
  const [inviteOpen, setInviteOpen] = useState(false)
  const toggle = useCallback(() => setOpen((value) => !value), [])
  const toggleInvite = useCallback(() => setInviteOpen((value) => !value), [])
  const shown = open || joined != null
  const value = useMemo(
    () => ({ joined, shown, toggle, inviteOpen, toggleInvite }),
    [joined, shown, toggle, inviteOpen, toggleInvite],
  )
  return <HomeworkMapOpenContext.Provider value={value}>{children}</HomeworkMapOpenContext.Provider>
}

const HOMEWORK_OPEN_BUTTON =
  'inline-flex min-h-9 items-center rounded-full border border-[#0D9488] bg-white px-3 py-1 text-sm font-semibold text-[#0D9488] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]'

/** Sticky classroom entry on the official map. The list itself renders above the path. */
export function HomeworkMapSticky() {
  const { shown, toggle } = useHomeworkMapOpen()
  return (
    <div data-testid="hw-map-entry" data-hw-place="top" data-soft-motion="off" className="mb-2">
      <button
        type="button"
        data-testid="hw-student-open"
        aria-expanded={shown}
        onClick={toggle}
        className="block min-h-9 w-full rounded-xl px-0.5 py-1 text-left text-base font-bold text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
      >
        <BiKey name="hw.student.title" />
      </button>
    </div>
  )
}

/** Invite stays in the sticky controls until the student joins, so it is not buried under the path. */
export function HomeworkMapInviteButton() {
  const { joined, inviteOpen, toggleInvite } = useHomeworkMapOpen()
  if (joined) return null
  return (
    <button
      type="button"
      data-testid="class-map-invite-open"
      aria-expanded={inviteOpen}
      onClick={toggleInvite}
      className="mb-2 inline-flex min-h-9 items-center rounded-full border border-[#0D9488] bg-white px-3 py-1 text-sm font-semibold text-[#0D9488] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
    >
      <BiKey name="class.student.inviteTitle" />
    </button>
  )
}

/** Homework list above the map path, so it is not stuck under the nodes. */
export function HomeworkMapBody() {
  const { t } = useT()
  const { shown } = useHomeworkMapOpen()
  if (!shown) return null
  return (
    <div data-testid="hw-map-body" data-hw-place="above-path" data-soft-motion="off" className="mt-3 space-y-3">
      <p className="text-sm leading-relaxed text-slate-600">{t('hw.student.mapEntry')}</p>
      <HomeworkStudent splitByYear />
    </div>
  )
}

/**
 * Invite stays findable before a student joins, and off the map home after they join.
 * It is not rendered under the path with the homework entry.
 */
export function HomeworkMapInvite() {
  const { joined, inviteOpen } = useHomeworkMapOpen()
  if (joined || !inviteOpen) return null
  return (
    <div data-testid="class-map-invite" data-hw-place="above-path" data-soft-motion="off" className="mt-3">
      <ClassInviteJoin />
    </div>
  )
}

/** Learning-map entry. The bottom bar does not gain a tab. */
export function HomeworkMapEntry() {
  const { t } = useT()
  const joined = useJoinedClassroom()
  const [open, setOpen] = useState(false)
  const shown = open || joined != null
  return (
    <div data-testid="hw-map-entry" data-soft-motion="off" className="mt-3 space-y-3">
      {joined ? null : <ClassInviteJoin />}
      <button
        type="button"
        data-testid="hw-student-open"
        aria-expanded={shown}
        onClick={() => setOpen((value) => !value)}
        className={HOMEWORK_OPEN_BUTTON}
      >
        {t('hw.student.title')}
      </button>
      <p className="text-sm leading-relaxed text-slate-600">{t('hw.student.mapEntry')}</p>
      {shown ? <HomeworkStudent /> : null}
    </div>
  )
}

function HomeworkYearEmpty() {
  const { t } = useT()
  return (
    <div role="status" data-testid="hw-student-empty" className="space-y-2 rounded-2xl bg-white px-3 py-3">
      <p className="text-sm text-slate-700">{t('hw.student.empty')}</p>
      <p className="text-sm leading-relaxed text-slate-600">{t('hw.student.emptyHint')}</p>
    </div>
  )
}

export { HomeworkYearEmpty }

/** Map1 homework tab. Not joined: the issued invite-code join. Joined: the year-split list. */
export function HomeworkTabFace() {
  const { t } = useT()
  const joined = useJoinedClassroom()
  if (!joined) {
    return (
      <section data-testid="hw-tab" data-hw-tab="join" data-soft-motion="off" className="space-y-3">
        <h2 className="text-xl font-bold text-slate-900">{t('hw.student.title')}</h2>
        <ClassInviteJoin showMapEntry={false} />
      </section>
    )
  }
  return <HomeworkStudent splitByYear showMapEntry={false} />
}

type ListedCard = {
  id: string
  assignment: StaffAssignment
  due: string
  title: string
  instructions: string
}

function JoinedHomework({
  room,
  mapForm,
  showMapEntry = true,
}: {
  room: InviteRoom
  mapForm: MapHomeworkForm | null
  showMapEntry?: boolean
}) {
  const { t } = useT()
  const titleId = 'hw-student-joined-title'
  const [interactiveWanted, setInteractiveWanted] = useState(false)
  const showInteractive = mapForm === 's4'
  const interactiveOpen = showInteractive && interactiveWanted
  const live = {
    id: DEMO_ASSIGN_ID,
    classId: room.id,
    title: '',
    due: '',
    instructions: '',
    attach: 'paper' as const,
    demo: true,
  }
  const published = room.assignments
    .filter((row) => row.demo !== true && row.title.trim() !== '' && row.due.trim() !== '')
    .map((row) => ({
      id: row.id,
      classId: room.id,
      title: row.title,
      due: row.due,
      instructions: row.instructions,
      attach: row.attach,
      demo: false,
    }))
  const worksheet = learningWorksheetAssignment(room.id)
  const cards: ListedCard[] = [
    {
      id: live.id,
      assignment: live,
      due: t('assign.staff.demoDue'),
      title: t('assign.staff.demoTitle'),
      instructions: t('assign.staff.demoInstructions'),
    },
    {
      id: worksheet.id,
      assignment: worksheet,
      due: '',
      title: '',
      instructions: '',
    },
    ...published.map((assignment) => ({
      id: assignment.id,
      assignment,
      due: assignment.due,
      title: assignment.title,
      instructions: assignment.instructions,
    })),
  ]
  const shownCards = assignmentsForMapForm(cards, mapForm)
  const empty = shownCards.length === 0 && !showInteractive
  return (
    <section
      aria-labelledby={titleId}
      data-testid="hw-student-joined"
      data-class-name={room.name}
      data-hw-form={mapForm ?? 'all'}
      data-soft-motion="off"
      className="space-y-3 rounded-[2rem] border border-[#0D9488]/30 bg-[#FFF9E9] p-4"
    >
      <div>
        <h2 id={titleId} className="text-xl font-bold text-slate-900">
          {t('hw.student.title')}
        </h2>
        <p className="mt-1 text-sm font-semibold text-[#0D9488]">{t('hw.student.systemName')}</p>
        <p className="mt-2 flex flex-wrap items-center gap-2">
          <span className="inline-flex rounded-full bg-[#0D9488] px-3 py-1 text-sm font-semibold text-[#FFF9E9]">
            {t('class.staff.realChip')}
          </span>
          <span className="text-sm font-semibold text-slate-800">{room.name}</span>
        </p>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">{t('class.student.joinedHint')}</p>
      </div>
      {empty ? (
        <HomeworkYearEmpty />
      ) : (
        <>
          <p className="text-sm leading-relaxed text-slate-600">{t('hw.student.intro')}</p>
          <YearHomeworkList
            cards={shownCards}
            showInteractive={showInteractive}
            interactiveOpen={interactiveOpen}
            onToggleInteractive={() => setInteractiveWanted((value) => !value)}
            classId={room.id}
            roomCode={room.code}
            roomName={room.name}
            joined
          />
        </>
      )}
      <div className="rounded-3xl border border-[#0D9488]/30 bg-[#F6E7C1] px-4 py-3">
        <p className="text-sm leading-relaxed text-slate-700">{t('hw.student.privateNote')}</p>
        {showMapEntry ? <p className="mt-2 text-sm leading-relaxed text-slate-700">{t('hw.student.mapEntry')}</p> : null}
        <p className="mt-2 text-sm leading-relaxed text-slate-700">{t('hw.student.teacherCanOpen')}</p>
      </div>
    </section>
  )
}

function YearHomeworkList({
  cards,
  showInteractive,
  interactiveOpen,
  onToggleInteractive,
  classId = DEMO_CLASS_ID,
  roomCode = '',
  roomName = '',
  joined = false,
}: {
  cards: readonly ListedCard[]
  showInteractive: boolean
  interactiveOpen: boolean
  onToggleInteractive: () => void
  classId?: string
  roomCode?: string
  roomName?: string
  joined?: boolean
}) {
  const { t } = useT()
  const interactive = {
    title: t('hw.interactive.f4Community.title'),
    openLabel: t('hw.interactive.f4Community.open'),
    intro: t('hw.interactive.f4Community.intro'),
  }
  return (
    <div className={interactiveOpen ? 'grid items-start gap-3 xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]' : ''}>
      <ul className="m-0 list-none space-y-3 p-0">
        {showInteractive ? (
          <F4CommunityInteractiveCard
            title={interactive.title}
            openLabel={interactive.openLabel}
            intro={interactive.intro}
            open={interactiveOpen}
            onToggle={onToggleInteractive}
          />
        ) : null}
        {cards.map((card) => (
          <HomeworkCard
            key={card.id}
            assignment={card.assignment}
            due={card.due}
            title={card.title}
            instructions={card.instructions}
            classId={joined ? classId : card.assignment.classId}
            roomCode={roomCode}
            roomName={card.id === LEARNING_WORKSHEET_ASSIGN_ID ? '' : roomName}
            joined={joined}
          />
        ))}
      </ul>
      {interactiveOpen ? <F4CommunityClassroom title={interactive.title} intro={interactive.intro} /> : null}
    </div>
  )
}

export function HomeworkStudent({
  splitByYear = false,
  showMapEntry = true,
}: { splitByYear?: boolean; showMapEntry?: boolean } = {}) {
  const { t } = useT()
  const joined = useJoinedClassroom()
  const [form] = useQuestForm()
  const [interactiveWanted, setInteractiveWanted] = useState(false)
  const mapForm = splitByYear ? form : null
  const showInteractive = mapForm === 's4'
  const interactiveOpen = showInteractive && interactiveWanted
  const rows = assignmentsForMapForm(
    withLearningWorksheet(assignmentsForClass({ assignments: useAssignList() }, DEMO_CLASS_ID), DEMO_CLASS_ID),
    mapForm,
  )
  if (joined) return <JoinedHomework room={joined} mapForm={mapForm} showMapEntry={showMapEntry} />
  const titleId = 'hw-student-title'
  const demoCopy = {
    title: t('assign.staff.demoTitle'),
    due: t('assign.staff.demoDue'),
    instructions: t('assign.staff.demoInstructions'),
  }
  const f5Copy = {
    title: t('assign.staff.f5demoTitle'),
    due: t('assign.staff.f5demoDue'),
    instructions: t('assign.staff.f5demoInstructions'),
  }
  const cards: ListedCard[] = rows.map((assignment) => {
    const shown = visibleAssignment(assignment, demoCopy, f5Copy)
    return {
      id: assignment.id,
      assignment,
      due: shown.due,
      title: shown.title,
      instructions: assignment.id === F5_DEMO_ASSIGN_ID ? shown.instructions : '',
    }
  })
  const empty = cards.length === 0 && !showInteractive
  return (
    <section
      aria-labelledby={titleId}
      data-testid="hw-student"
      data-hw-form={mapForm ?? 'all'}
      data-soft-motion="off"
      className="space-y-3 rounded-[2rem] border border-[#0D9488]/30 bg-[#FFF9E9] p-4"
    >
      <div>
        <h2 id={titleId} className="text-xl font-bold text-slate-900">
          {t('hw.student.title')}
        </h2>
        <p className="mt-1 text-sm font-semibold text-[#0D9488]">{t('hw.student.systemName')}</p>
      </div>
      {empty ? (
        <HomeworkYearEmpty />
      ) : (
        <>
          <p className="text-sm leading-relaxed text-slate-600">{t('hw.student.intro')}</p>
          <p className="text-sm leading-relaxed text-slate-600">{t('hw.student.privateNote')}</p>
          <YearHomeworkList
            cards={cards}
            showInteractive={showInteractive}
            interactiveOpen={interactiveOpen}
            onToggleInteractive={() => setInteractiveWanted((value) => !value)}
          />
        </>
      )}
    </section>
  )
}

function saveHtml(name: string, html: string) {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function copy(key: string): string {
  return t(key as MessageKey)
}

function HomeworkDownloads({ assignmentId }: { assignmentId: string }) {
  const { t } = useT()
  const downloads =
    assignmentId === DEMO_ASSIGN_ID
      ? [
          { id: 'l3', label: t('hw.student.downloadL3'), lessonId: 'F4-U3-L3' },
          { id: 'l4', label: t('hw.student.downloadL4'), lessonId: 'F4-U3-L4' },
        ]
      : assignmentId === F5_DEMO_ASSIGN_ID
        ? [
            { id: 'f5-paper', label: t('hw.student.downloadF5Paper'), lessonId: 'F5-U3-L1' },
            { id: 'f5-instructions', label: t('hw.student.downloadF5Instructions'), lessonId: '' },
          ]
        : []
  if (downloads.length === 0) return null

  function download(id: string, lessonId: string) {
    if (id === 'f5-instructions') {
      const dueLine = `${t('hw.student.due')} ${t('assign.staff.f5demoDue')}`
      saveHtml(
        F5_INSTRUCTIONS_DOWNLOAD_NAME,
        homeworkInstructionsHtml({
          lang: HTML_LANG[getLocale()],
          title: t('assign.staff.f5demoTitle'),
          dueLine,
          instructions: t('assign.staff.f5demoInstructions'),
        }),
      )
      return
    }
    const lesson = worksheetLessonOf(lessonId)
    if (!lesson) return
    const file = worksheetDownloadFor(lesson, HTML_LANG[getLocale()], copy)
    saveHtml(file.name, file.html)
  }

  return (
    <div className="mt-3 flex flex-wrap gap-2" data-testid={`hw-student-downloads-${assignmentId}`}>
      {downloads.map((item) => (
        <button
          key={item.id}
          type="button"
          data-testid={`hw-download-${item.id}`}
          onClick={() => download(item.id, item.lessonId)}
          className="inline-flex min-h-9 items-center rounded-full border border-[#0D9488] bg-white px-4 py-2 text-left text-sm font-semibold text-[#0D9488]"
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}

function HomeworkCard({
  assignment,
  title,
  due,
  instructions,
  classId = DEMO_CLASS_ID,
  studentId = HW_LEARNER_ID,
  roomCode = '',
  roomName = '',
  joined = false,
}: {
  assignment: StaffAssignment
  title: string
  due: string
  instructions: string
  classId?: string
  studentId?: string
  roomCode?: string
  roomName?: string
  joined?: boolean
}) {
  const { t } = useT()
  const submissions = useHomeworkSubmissions()
  const joinedRoom = useJoinedClassroom()
  const [file, setFile] = useState<File | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const existing =
    submissions.find(
      (row) => row.classId === classId && row.assignmentId === assignment.id && row.studentId === studentId,
    ) ?? null
  const remoteName =
    joinedRoom?.submissions.find((row) => row.assignmentId === assignment.id && row.fileName)?.fileName ?? ''
  const handedName = existing?.fileName || remoteName
  const error = file ? homeworkFileError(file) : null
  const ready = file != null && error == null
  const inputId = `hw-student-file-${assignment.id}`

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!file || homeworkFileError(file)) return
    const id = homeworkSubmissionId(classId, assignment.id, studentId)
    const ok = submitHomework({
      classId,
      assignmentId: assignment.id,
      studentId,
      fileName: file.name,
    })
    if (!ok) return
    if (joined && roomCode) void submitJoinedHomework({ assignmentId: assignment.id, fileName: file.name })
    rememberHomeworkFile(id, file)
    if (inputRef.current) inputRef.current.value = ''
    setFile(null)
  }

  const handedIn = handedName !== ''
  return (
    <li
      data-testid={`hw-student-card-${assignment.id}`}
      data-hw-handed-in={handedIn ? 'true' : 'false'}
      className={
        joined
          ? 'rounded-3xl border-2 border-[#0D9488] bg-white p-4'
          : 'rounded-3xl border border-[#0D9488]/30 bg-white p-4'
      }
    >
      {assignment.id === LEARNING_WORKSHEET_ASSIGN_ID ? <LearningWorksheetFile /> : null}
      {title ? <h3 className="text-lg font-bold text-slate-900">{title}</h3> : null}
      {joined && roomName ? <p className="mt-1 text-sm text-slate-700">{roomName}</p> : null}
      {joined || due ? (
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-700">
          {joined ? (
            <span
              className={
                handedIn
                  ? 'inline-flex rounded-full bg-[#0D9488] px-3 py-1 text-sm font-semibold text-[#FFF9E9]'
                  : 'inline-flex rounded-full bg-slate-200 px-3 py-1 text-sm font-semibold text-slate-600'
              }
            >
              {handedIn ? t('inspect.practice.submitted') : t('inspect.practice.notSubmitted')}
            </span>
          ) : null}
          {due ? (
            <span>
              {t('hw.student.due')} {due}
            </span>
          ) : null}
        </p>
      ) : null}
      {assignment.id === LEARNING_WORKSHEET_ASSIGN_ID && !joined && !handedIn ? (
        <p className="mt-3 text-sm leading-relaxed text-slate-600">{t('hw.student.wholeFile')}</p>
      ) : null}
      {instructions ? <p className="mt-2 text-sm leading-relaxed text-slate-700">{instructions}</p> : null}
      {joined && assignment.id === DEMO_ASSIGN_ID ? (
        <p className="mt-3">
          <span className="inline-flex max-w-full rounded-full border border-[#0D9488] bg-white px-3 py-1 text-left text-sm font-semibold text-[#0D9488]">
            {t('assign.staff.attachPaper')}
          </span>
        </p>
      ) : null}
      <HomeworkDownloads assignmentId={assignment.id} />
      {handedName ? <p className="mt-2 text-sm font-semibold text-[#0D9488]">{handedName}</p> : null}
      {joined ? (
        <form onSubmit={submit} className="mt-3 space-y-3">
          <p className="text-sm leading-relaxed text-slate-600">{t('hw.student.wholeFile')}</p>
          <div>
            <p className="text-sm font-semibold text-slate-800">{t('hw.student.upload')}</p>
            <p className="mt-1 text-sm text-slate-700">{t('hw.staff.genericFile')}</p>
            <p className="text-sm text-slate-600">{t('hw.staff.pagesHint')}</p>
          </div>
          <label
            htmlFor={inputId}
            className="inline-flex min-h-9 cursor-pointer items-center rounded-full border border-[#0D9488] bg-white px-4 py-2 text-sm font-semibold text-[#0D9488]"
          >
            {t('hw.student.upload')}
            <input
              ref={inputRef}
              id={inputId}
              type="file"
              accept="application/pdf,image/*"
              data-testid={`hw-student-file-${assignment.id}`}
              data-hw-file-error={error ?? ''}
              className="sr-only"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </label>
          {file ? <p className="text-sm text-slate-700">{file.name}</p> : null}
          <button
            type="submit"
            data-testid={`hw-student-submit-${assignment.id}`}
            disabled={!ready}
            className="whitespace-nowrap rounded-full bg-[#0D9488] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            {t('hw.student.upload')}
          </button>
        </form>
      ) : handedIn ? (
        <p className="mt-3 text-sm leading-relaxed text-slate-700" data-testid={`hw-student-handed-${assignment.id}`}>
          {t('hw.student.handedQuiet')}
        </p>
      ) : (
        <form onSubmit={submit} className="mt-3 space-y-3">
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept="application/pdf,image/*"
            data-testid={`hw-student-file-${assignment.id}`}
            data-hw-file-error={error ?? ''}
            className="sr-only"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
          {file ? <p className="text-sm text-slate-700">{file.name}</p> : null}
          <button
            type={ready ? 'submit' : 'button'}
            data-testid={`hw-student-submit-${assignment.id}`}
            onClick={() => {
              if (!ready) inputRef.current?.click()
            }}
            className="inline-flex min-h-9 items-center whitespace-nowrap rounded-full bg-[#0D9488] px-4 py-2 text-sm font-semibold text-white"
          >
            {t('hw.student.uploadAndHandIn')}
          </button>
        </form>
      )}
    </li>
  )
}
