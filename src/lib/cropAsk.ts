/**
 * Look closely: one device-local draft library for both maps.
 * A draft is learning support. It never writes a practice band,
 * a school reference, or an official score.
 */
import { SLOT_IDS } from './sbaArtworkSlots.ts'
import { emptyOutline, type OutlineState } from './sbaSeriesOutline.ts'
import { portfolioKey } from './teacherDraftBand.ts'

export const CROP_ASK_KEY = 'va-nexus:crop-ask:v1'
export const CROP_ASK_PATH = '/api/crop-ask'

export const CROP_ASK_AXES = ['theme', 'research', 'media', 'process', 'reflect', 'visual'] as const
export type CropAskAxis = (typeof CROP_ASK_AXES)[number]

export const CROP_ASK_GRADES = ['f1', 'f2', 'f3', 'f4', 'f5', 'f6'] as const
export type CropAskGrade = (typeof CROP_ASK_GRADES)[number]

const CROP_ASK_GRADE_LABEL = {
  f1: 'map.grade.f1',
  f2: 'map.grade.f2',
  f3: 'map.grade.f3',
  f4: 'map.grade.f4',
  f5: 'map.grade.f5',
  f6: 'map.grade.f6',
} as const

/** Year chip for Look closely. Follows the selected form, including Form 1–3. */
export function cropAskGradeLabel(grade: CropAskGrade): (typeof CROP_ASK_GRADE_LABEL)[CropAskGrade] {
  return CROP_ASK_GRADE_LABEL[grade]
}

export const CROP_ASK_DEMOS = ['a', 'b', 'c'] as const
export type CropAskDemoId = (typeof CROP_ASK_DEMOS)[number]

export type CropAskPhase =
  | 'noImage'
  | 'needCrop'
  | 'ready'
  | 'generating'
  | 'pending'
  | 'edited'
  | 'confirmed'
  | 'failed'

export type CropRect = { x: number; y: number; w: number; h: number }

export type CropAskSections = {
  seen: string
  meaning: string
  use: string
}

/** Saved series-outline fields the main analysis is allowed to follow. */
export type CropAskOutlinePiece = {
  slot: 1 | 2 | 3 | 4
  workingTitle: string
  media: string
  linkToTheme: string
  progressionFromPrev: string
  /** Text from the four-work plan (`portfolio.arc1`–`arc4`), separate from the piece-detail fields. */
  plannedArc: string
}

export type CropAskOutlineContext = {
  themeTitle: string
  themeWhy: string
  keywords: string
  pieces: CropAskOutlinePiece[]
}

/** Result of checking the uploaded image before the three sections are written. */
export type CropAskBackgroundStatus = 'found' | 'notFound' | 'failed'

export type GroundingChunk = { uri: string; title: string }

export type CropAskBackgroundLookup =
  | { status: 'found'; title: string; artist: string; background: string; meaning: string }
  | { status: 'notFound' | 'failed' }

export type CropAskDraft = {
  id: string
  unitId: string
  unitTitle: string
  grade: CropAskGrade
  studentId: string
  studentKey: string
  demoId: CropAskDemoId | null
  imageDataUrl: string | null
  /**
   * The student removed this look-closely image.
   * While true, a later-preview URL must not fill the empty slot back in.
   */
  imageClearedByUser: boolean
  crop: CropRect | null
  sections: CropAskSections | null
  modelSections: CropAskSections | null
  /** How the uploaded image's background check ended. Null on older drafts. */
  background: CropAskBackgroundStatus | null
  /** Reasonable estimate for an unconfirmed work. Null when confirmed, or when no estimate was made. */
  speculation: string | null
  axes: CropAskAxis[]
  status: CropAskPhase
  failReason: 'failed' | 'unavailable' | null
  updatedAt: string
}

export type CropAskStore = {
  version: 1
  open: boolean
  drafts: CropAskDraft[]
}

export type CropAskMeta = {
  unitId: string
  unitTitle: string
  grade: CropAskGrade
  studentId: string
  studentKey: string
  demoId: CropAskDemoId | null
  now?: string
}

export type CropAskResult =
  | { ok: true; sections: CropAskSections; background: CropAskBackgroundStatus | null; speculation: string | null }
  | { ok: false; reason: 'failed' | 'unavailable' | 'aborted' }

/** Shown inside the meaning section only when the uploaded work is not confirmed. */
export type SpeculationDisplay = { kind: 'hidden' } | { kind: 'estimate'; text: string } | { kind: 'pending' }

const AXIS_SET = new Set<string>(CROP_ASK_AXES)
const GRADE_SET = new Set<string>(CROP_ASK_GRADES)
const DEMO_SET = new Set<string>(CROP_ASK_DEMOS)
const SECTION_MIN = 4
const SECTION_MAX = 500
const USE_SECTION_MAX = 4000
const SPECULATION_MIN = 8
const SPECULATION_MAX = 500
const DATA_URL_MAX = 900_000
const UNIT_ID = /^F[1-6]-U\d+-[A-Z0-9-]+$/

/**
 * Official-grade phrases and English practice-band ids are a hard leak.
 * The four Chinese band words are not: they also sit inside live unit titles
 * (起步) and in ordinary description (構圖穩固, 色彩良好, 技巧仍然發展中).
 * Those words are blocked only when the field is just that label, or when
 * the text assigns the student or the work to one of the four bands.
 */
const HARD_ANALYSIS_LEAK =
  /practice-emerging|practice-developing|practice-secure|practice-strong|正式成績|正式成绩|正式分數|正式分数|公開試成績|公开试成绩|校本評核分數|校本评核分数|\bDSE\b|\bSBA\s*[0-9]|ArtInSight|洞察藝術|洞察艺术|ArtGPT|crop-and-ask|5\*\*|HKEAA/i

const PRACTICE_BAND_WORDS = new Set(['起步', '發展中', '发展中', '穩固', '稳固', '良好'])
const PRACTICE_BAND_WORD = '(?:起步|發展中|发展中|穩固|稳固|良好)'
const BAND_EDGE = '(?![\\u4e00-\\u9fff])'
const BAND_SPLIT = /[\s"'「」『』“”‘’（）()【】[\]：:，,。．.！!？?、·・／/]+/

const BAND_ASSIGNMENT = new RegExp(
  `(?:學生|学生|同學|同学|作品|習作|习作)(?:\\s*[：:]\\s*[「『"“']?${PRACTICE_BAND_WORD}${BAND_EDGE}|.{0,18}?(?:屬於|属于|評為|评为|評做|评做|評成|评成|定為|定为|定做|定成|標成|标成|標為|标为|列為|列为|達到|达到|處於|处于|處于|係|是|屬|属)\\s*[「『"“']?${PRACTICE_BAND_WORD}${BAND_EDGE})`,
)

const BAND_LABEL = new RegExp(
  `(?:練習等級|练习等级|練習帶|练习带|表現參考|表现参考|等級|等级|\\bband\\b)[\\s：:係是為为・·／/]{0,4}[「『"“']?${PRACTICE_BAND_WORD}${BAND_EDGE}`,
  'i',
)

function isBarePracticeBand(text: string): boolean {
  const parts = text.split(BAND_SPLIT).filter(Boolean)
  return parts.length > 0 && parts.every((part) => PRACTICE_BAND_WORDS.has(part))
}

function blocksAnalysisText(text: string): boolean {
  return HARD_ANALYSIS_LEAK.test(text) || isBarePracticeBand(text) || BAND_LABEL.test(text) || BAND_ASSIGNMENT.test(text)
}

/** An estimate must not name a work, an artist, a school, or a date the crop did not confirm. */
const SPECULATION_FORBIDDEN =
  /作品名|作者|畫家|画家|畫派|画派|流派|風格歸屬|风格归属|正式鑑定|正式鉴定|已知出處|已知出处|formal identification|known source|attributed to|\bthe artist\b|\bthe title\b|\bartist is\b|\btitle is\b|《[^》]{1,60}》|\b(?:1[0-9]{3}|20[0-2][0-9])\b/i

const UNIT_AXES: Record<string, readonly CropAskAxis[]> = {
  'F4-U2-DRAW-DESIGN': ['theme', 'visual'],
  'F4-U3-COMMUNITY': ['research', 'process'],
  'F4-U4-SELF-RESEARCH': ['research', 'reflect'],
  'F5-U2-AESTHETIC': ['theme', 'visual'],
  'F5-U3-HERITAGE': ['research', 'process'],
  'F5-U7-PORTFOLIO': ['process', 'reflect'],
  'F6-U3-DAILY': ['theme', 'visual'],
  'F6-U4-LITERATI': ['research', 'reflect'],
  'F6-U6-PORTFOLIO': ['process', 'reflect'],
}

export function emptyCropAskStore(): CropAskStore {
  return { version: 1, open: false, drafts: [] }
}

export function referenceAxesForUnit(unitId: string): CropAskAxis[] {
  const mapped = UNIT_AXES[unitId]
  const axes = (mapped ?? ['visual']).filter((id) => AXIS_SET.has(id))
  const unique = [...new Set(axes)]
  if (unique.length === 0 || unique.length >= CROP_ASK_AXES.length) return ['visual']
  return unique
}

export function currentUnitFace(
  units: readonly { id: string; title: string }[],
  openId: string | null,
): { id: string; title: string } | null {
  const usable = units.filter((unit) => UNIT_ID.test(unit.id) && unit.title.trim())
  if (usable.length === 0) return null
  if (openId) {
    const open = usable.find((unit) => unit.id === openId)
    if (open) return { id: open.id, title: open.title.trim() }
  }
  return { id: usable[0].id, title: usable[0].title.trim() }
}

export function bindCropAskStudent(input: {
  activePortfolio: string
  students: readonly { id: string; name: string; demoId: CropAskDemoId | null }[]
}): { studentId: string; studentKey: string; demoId: CropAskDemoId | null } {
  const key = portfolioKey(input.activePortfolio)
  if (key) {
    const named = input.students.find((student) => !student.demoId && portfolioKey(student.name) === key)
    if (named) return { studentId: named.id, studentKey: portfolioKey(named.name), demoId: null }
    return { studentId: `name:${key}`, studentKey: key, demoId: null }
  }
  const demo = input.students.find((student) => student.demoId === 'a') ?? input.students.find((student) => student.demoId)
  if (demo?.demoId) return { studentId: demo.id, studentKey: `demo:${demo.demoId}`, demoId: demo.demoId }
  return { studentId: 'device', studentKey: '', demoId: null }
}

export function staffUsesDemo(
  students: readonly { demoId: string | null }[],
  rows: readonly { demoId: CropAskDemoId | null }[],
): boolean {
  if (rows.some((row) => row.demoId)) return true
  return students.length > 0 && students.every((student) => student.demoId)
}

export function staffNeedsNames(
  students: readonly { name: string; demoId: string | null }[],
  rows: readonly { studentKey: string; demoId: CropAskDemoId | null }[],
): boolean {
  const roster = students.some((student) => student.demoId || student.name.trim())
  if (roster) return false
  return rows.every((row) => !row.studentKey && !row.demoId)
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function round4(value: number): number {
  return Math.round(value * 10000) / 10000
}

/** A region inside the image. The full frame is not a region. */
export function normalizeCrop(rect: CropRect | null | undefined): CropRect | null {
  if (!rect) return null
  const x = Number(rect.x)
  const y = Number(rect.y)
  const w = Number(rect.w)
  const h = Number(rect.h)
  if (![x, y, w, h].every((n) => Number.isFinite(n))) return null
  const left = clamp(Math.min(x, x + w), 0, 1)
  const top = clamp(Math.min(y, y + h), 0, 1)
  const width = clamp(Math.abs(w), 0, 1 - left)
  const height = clamp(Math.abs(h), 0, 1 - top)
  if (width < 0.04 || height < 0.04) return null
  if (width >= 0.98 && height >= 0.98) return null
  return { x: round4(left), y: round4(top), w: round4(width), h: round4(height) }
}

export function cropSourceRect(
  imageWidth: number,
  imageHeight: number,
  crop: CropRect | null,
): { sx: number; sy: number; sw: number; sh: number } | null {
  const norm = normalizeCrop(crop)
  if (!norm) return null
  const width = Math.round(imageWidth)
  const height = Math.round(imageHeight)
  if (width < 2 || height < 2) return null
  const sx = Math.round(norm.x * width)
  const sy = Math.round(norm.y * height)
  const sw = Math.max(1, Math.round(norm.w * width))
  const sh = Math.max(1, Math.round(norm.h * height))
  if (sw < 8 || sh < 8) return null
  if (sx <= 1 && sy <= 1 && sw >= width - 2 && sh >= height - 2) return null
  return { sx, sy, sw: Math.min(sw, width - sx), sh: Math.min(sh, height - sy) }
}

export function requestGuard(input: { hasImage: boolean; crop: CropRect | null }): 'ok' | 'noImage' | 'needCrop' {
  if (!input.hasImage) return 'noImage'
  if (!normalizeCrop(input.crop)) return 'needCrop'
  return 'ok'
}

export function existingUploadedImage(input: { previewUrl: string | null; mime: string | null }): string | null {
  if (!input.previewUrl || !input.mime) return null
  if (!input.mime.toLowerCase().startsWith('image/')) return null
  if (input.previewUrl.startsWith('javascript:')) return null
  return input.previewUrl
}

function cleanLine(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

export function cleanSectionText(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const text = cleanLine(value).slice(0, SECTION_MAX)
  if (text.length < SECTION_MIN || text.length > SECTION_MAX) return null
  if (blocksAnalysisText(text)) return null
  return text
}

const OUTLINE_FIELD_MAX = 240

/**
 * Simplified characters and written forms that must not appear in new zh-Hant analysis.
 * Each source character is rewritten before the text is shown.
 */
const REPLACEMENTS: ReadonlyArray<readonly [string, string]> = [
  ['\u7EFF', '\u7DA0'],
  ['\u7EA2', '\u7D05'],
  ['\u84DD', '\u85CD'],
  ['\u9EC4', '\u9EC3'],
  ['\u989C', '\u984F'],
  ['\u753B', '\u756B'],
  ['\u7EBF', '\u7DDA'],
  ['\u6784', '\u69CB'],
  ['\u56FE', '\u5716'],
  ['\u5BF9', '\u5C0D'],
  ['\u5C42', '\u5C64'],
  ['\u8D28', '\u8CEA'],
  ['\u7EC6', '\u7D30'],
  ['\u8282', '\u7BC0'],
  ['\u89C2', '\u89C0'],
  ['\u827A', '\u85DD'],
  ['\u672F', '\u8853'],
  ['\u521B', '\u5275'],
  ['\u73B0', '\u73FE'],
  ['\u70B9', '\u9EDE'],
  ['\u8FB9', '\u908A'],
  ['\u9634', '\u9670'],
  ['\u8C03', '\u8ABF'],
  ['\u5757', '\u584A'],
  ['\u7B14', '\u7B46'],
  ['\u89E6', '\u89F8'],
  ['\u89C6', '\u8996'],
  ['\u89C9', '\u89BA'],
  ['\u5B9E', '\u5BE6'],
  ['\u56FD', '\u570B'],
  ['\u95E8', '\u9580'],
  ['\u957F', '\u9577'],
  ['\u8FD9', '\u9019'],
  ['\u4E2A', '\u500B'],
  ['\u8FD8', '\u9084'],
  ['\u8FC7', '\u904E'],
  ['\u65F6', '\u6642'],
  ['\u95F4', '\u9593'],
  ['\u4E3A', '\u70BA'],
  ['\u4E0E', '\u8207'],
  ['\u4ECE', '\u5F9E'],
  ['\u4F1A', '\u6703'],
  ['\u8BF4', '\u8AAA'],
  ['\u8BA9', '\u8B93'],
  ['\u7ED9', '\u7D66'],
  ['\u65E0', '\u7121'],
  ['\u4E1C', '\u6771'],
  ['\u534E', '\u83EF'],
  ['\u4E3D', '\u9E97'],
  ['\u4F53', '\u9AD4'],
  ['\u98CE', '\u98A8'],
  ['\u6C14', '\u6C23'],
  ['\u4E91', '\u96F2'],
  ['\u7535', '\u96FB'],
  ['\u673A', '\u6A5F'],
  ['\u5F00', '\u958B'],
  ['\u5173', '\u95DC'],
  ['\u4E66', '\u66F8'],
  ['\u5199', '\u5BEB'],
  ['\u5E08', '\u5E2B'],
  ['\u5B66', '\u5B78'],
  ['\u4E60', '\u7FD2'],
  ['\u9898', '\u984C'],
  ['\u95EE', '\u554F'],
  ['\u540E', '\u5F8C'],
  ['\u7684', '\u5605'],
  ['\u5728', '\u55BA'],
  ['\u628A', '\u5C07'],
  ['\u4F86', '\u53BB'],
  ['\u6765', '\u53BB'],
  ['\u54EA', '\u908A'],
  ['\u5427', '\u5566'],
  ['\u771E', '\u771F'],
  ['\u5649', '\u5481'],
  ['\u55F0', '\u5462'],
  ['\u5572', ''],
  ['\u754C', ''],
  ['\u5487', ''],
  ['\u5609', ''],
  ['\u95D8', ''],
  ['\u5618', ''],
  ['\u55EC', ''],
  ['\u564F', ''],
  ['\u95DE', ''],
  ['\u647B', ''],
]

const NEW_ZH_HANT_FORBIDDEN = new RegExp(`[${REPLACEMENTS.map(([from]) => from).join('')}]`)

/** Rewrites simplified characters and written forms before a zh-Hant analysis is shown. */
export function normalizeCantoneseText(value: string): string {
  let text = value
  for (const [from, to] of REPLACEMENTS) {
    if (text.includes(from)) text = text.split(from).join(to)
  }
  return text
}

function clipOutlineField(value: string): string {
  return cleanLine(value).slice(0, OUTLINE_FIELD_MAX)
}

function plannedArcField(outline: OutlineState, slot: 1 | 2 | 3 | 4): string {
  return clipOutlineField(outline.portfolio[`arc${slot}`])
}

function pieceHasSavedText(piece: CropAskOutlinePiece | undefined): boolean {
  if (!piece) return false
  return Boolean(piece.workingTitle || piece.media || piece.linkToTheme || piece.progressionFromPrev || piece.plannedArc)
}

export const CROP_ASK_EMPTY_USE = {
  'zh-Hant': '系列大綱暫時未有可跟嘅資料。你可先去作品集填主題或作品 1 至 4，再返嚟睇意見。呢度唔會另造一套課程。',
  'zh-Hans': '系列大纲暂时没有可参考的资料。你可以先到作品集填写主题或作品 1 至 4，再回来看意见。这里不会另造一套课程。',
  en: 'The series outline has nothing to follow yet. Fill in the theme or pieces 1 to 4 in the portfolio, then come back for advice. This will not invent a second curriculum.',
} as const

export function emptyUseSentence(locale: string): string {
  if (locale === 'en') return CROP_ASK_EMPTY_USE.en
  if (locale === 'zh-Hans') return CROP_ASK_EMPTY_USE['zh-Hans']
  return CROP_ASK_EMPTY_USE['zh-Hant']
}

export function emptyCropAskOutline(): CropAskOutlineContext {
  return { themeTitle: '', themeWhy: '', keywords: '', pieces: [] }
}

/** Reads the outline already stored for the portfolio. Empty fields stay empty. */
export function cropAskOutlineFromState(state: OutlineState | null | undefined): CropAskOutlineContext {
  const outline = state ?? emptyOutline()
  const pieces: CropAskOutlinePiece[] = []
  for (const slot of SLOT_IDS) {
    const piece = outline.pieces[slot]
    const workingTitle = clipOutlineField(piece.workingTitle)
    const media = clipOutlineField(piece.media)
    const linkToTheme = clipOutlineField(piece.linkToTheme)
    const progressionFromPrev = clipOutlineField(piece.progressionFromPrev)
    const plannedArc = plannedArcField(outline, slot)
    const started = piece.status !== 'notStarted'
    if (!started && !workingTitle && !media && !linkToTheme && !progressionFromPrev && !plannedArc) continue
    pieces.push({ slot, workingTitle, media, linkToTheme, progressionFromPrev, plannedArc })
  }
  return {
    themeTitle: clipOutlineField(outline.portfolio.themeTitle),
    themeWhy: clipOutlineField(outline.portfolio.themeWhy),
    keywords: clipOutlineField(outline.portfolio.keywords),
    pieces,
  }
}

export function readCropAskOutline(value: unknown): CropAskOutlineContext {
  if (!value || typeof value !== 'object') return emptyCropAskOutline()
  const record = value as Record<string, unknown>
  const text = (item: unknown) => (typeof item === 'string' ? clipOutlineField(item) : '')
  const pieces: CropAskOutlinePiece[] = []
  const seen = new Set<number>()
  if (Array.isArray(record.pieces)) {
    for (const row of record.pieces) {
      if (!row || typeof row !== 'object') continue
      const slot = (row as { slot?: unknown }).slot
      if (slot !== 1 && slot !== 2 && slot !== 3 && slot !== 4) continue
      if (seen.has(slot)) continue
      seen.add(slot)
      pieces.push({
        slot,
        workingTitle: text((row as { workingTitle?: unknown }).workingTitle),
        media: text((row as { media?: unknown }).media),
        linkToTheme: text((row as { linkToTheme?: unknown }).linkToTheme),
        progressionFromPrev: text((row as { progressionFromPrev?: unknown }).progressionFromPrev),
        plannedArc: text((row as { plannedArc?: unknown }).plannedArc),
      })
    }
  }
  pieces.sort((a, b) => a.slot - b.slot)
  return {
    themeTitle: text(record.themeTitle),
    themeWhy: text(record.themeWhy),
    keywords: text(record.keywords),
    pieces,
  }
}

export function cropAskOutlineFollowable(outline: CropAskOutlineContext): boolean {
  if (outline.themeTitle || outline.themeWhy || outline.keywords) return true
  return outline.pieces.length > 0
}

export function pieceSlotLabel(locale: string, slot: 1 | 2 | 3 | 4): string {
  return locale === 'en' ? `Piece ${slot}` : `作品${slot}`
}

/** Strings the filled use section must repeat from the saved outline, including all four SBA pieces. */
export function outlineQuoteTokens(locale: string, outline: CropAskOutlineContext): string[] {
  const tokens: string[] = []
  for (const value of [outline.themeTitle, outline.themeWhy, outline.keywords]) {
    if (value) tokens.push(value)
  }
  if (cropAskOutlineFollowable(outline)) {
    for (const slot of [1, 2, 3, 4] as const) tokens.push(pieceSlotLabel(locale, slot))
  }
  for (const piece of outline.pieces) {
    for (const value of [piece.workingTitle, piece.media, piece.linkToTheme, piece.progressionFromPrev, piece.plannedArc]) {
      if (value) tokens.push(value)
    }
  }
  return tokens
}

function compactText(value: string): string {
  return value.replace(/\s+/g, '')
}

function shownField(locale: string, value: string): string {
  return locale === 'zh-Hant' ? normalizeCantoneseText(value) : value
}

function fieldShown(locale: string, hay: string, token: string): boolean {
  const needle = compactText(shownField(locale, token))
  if (!needle) return true
  return compactText(shownField(locale, hay)).includes(needle)
}

const PIECE_CN = ['一', '二', '三', '四'] as const

function pieceLabelShown(locale: string, hay: string, slot: 1 | 2 | 3 | 4): boolean {
  if (locale === 'en') return new RegExp(`\\bPiece\\s*${slot}\\b`, 'i').test(hay)
  const flat = compactText(hay)
  return flat.includes(`作品${slot}`) || flat.includes(`作品${PIECE_CN[slot - 1]}`)
}

function splitKeywords(value: string): string[] {
  return value
    .split(/[,，、/]+/)
    .map((part) => part.trim())
    .filter(Boolean)
}

function officialOutputOk(locale: string, text: string): boolean {
  if (locale !== 'zh-Hant') return true
  return !NEW_ZH_HANT_FORBIDDEN.test(text)
}

function officialSection(locale: string, value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null
  const prepared = locale === 'zh-Hant' ? normalizeCantoneseText(value) : value
  const text = cleanLine(prepared).slice(0, max)
  if (text.length < SECTION_MIN) return null
  if (blocksAnalysisText(text) || !officialOutputOk(locale, text)) return null
  return text
}

function groundingLines(locale: string, outline: CropAskOutlineContext, hay: string): string[] {
  const lines: string[] = []
  if (outline.themeTitle && !fieldShown(locale, hay, outline.themeTitle)) {
    const theme = shownField(locale, outline.themeTitle)
    lines.push(locale === 'en' ? `Saved theme: ${theme}` : `已存主題：${theme}`)
  }
  if (outline.themeWhy && !fieldShown(locale, hay, outline.themeWhy)) {
    const why = shownField(locale, outline.themeWhy)
    lines.push(locale === 'en' ? `Saved reason: ${why}` : `已存原因：${why}`)
  }
  for (const word of splitKeywords(outline.keywords)) {
    if (fieldShown(locale, hay, word)) continue
    const keyword = shownField(locale, word)
    lines.push(locale === 'en' ? `Keyword: ${keyword}` : `關鍵字：${keyword}`)
  }
  const bySlot = new Map(outline.pieces.map((piece) => [piece.slot, piece]))
  for (const slot of [1, 2, 3, 4] as const) {
    const label = pieceSlotLabel(locale, slot)
    const piece = bySlot.get(slot)
    const bits: string[] = []
    if (piece?.workingTitle && !fieldShown(locale, hay, piece.workingTitle)) bits.push(shownField(locale, piece.workingTitle))
    if (piece?.media && !fieldShown(locale, hay, piece.media)) {
      bits.push(locale === 'en' ? `medium ${shownField(locale, piece.media)}` : `媒介係${shownField(locale, piece.media)}`)
    }
    if (piece?.linkToTheme && !fieldShown(locale, hay, piece.linkToTheme)) {
      bits.push(locale === 'en' ? `theme link ${shownField(locale, piece.linkToTheme)}` : `主題連繫係${shownField(locale, piece.linkToTheme)}`)
    }
    if (piece?.progressionFromPrev && !fieldShown(locale, hay, piece.progressionFromPrev)) {
      bits.push(locale === 'en' ? `progress ${shownField(locale, piece.progressionFromPrev)}` : `進度係${shownField(locale, piece.progressionFromPrev)}`)
    }
    if (piece?.plannedArc && !fieldShown(locale, hay, piece.plannedArc)) {
      bits.push(
        locale === 'en'
          ? `planned development ${shownField(locale, piece.plannedArc)}`
          : `推進計劃係${shownField(locale, piece.plannedArc)}`,
      )
    }
    const labelMissing = !pieceLabelShown(locale, hay, slot)
    if (bits.length === 0 && !labelMissing) continue
    if (bits.length === 0) {
      lines.push(locale === 'en' ? `${label} has no saved fields` : `${label}未有已存欄位`)
      continue
    }
    lines.push(locale === 'en' ? `${label}: ${bits.join('; ')}` : `${label}：${bits.join('，')}`)
  }
  return lines
}

function outlineUseFollows(locale: string, use: string, outline: CropAskOutlineContext): boolean {
  if (outline.themeTitle && !fieldShown(locale, use, outline.themeTitle)) return false
  if (outline.themeWhy && !fieldShown(locale, use, outline.themeWhy)) return false
  if (splitKeywords(outline.keywords).some((word) => !fieldShown(locale, use, word))) return false
  if (!cropAskOutlineFollowable(outline)) return true
  for (const slot of [1, 2, 3, 4] as const) {
    if (!pieceLabelShown(locale, use, slot)) return false
  }
  for (const piece of outline.pieces) {
    if (piece.workingTitle && !fieldShown(locale, use, piece.workingTitle)) return false
    if (piece.media && !fieldShown(locale, use, piece.media)) return false
    if (piece.linkToTheme && !fieldShown(locale, use, piece.linkToTheme)) return false
    if (piece.progressionFromPrev && !fieldShown(locale, use, piece.progressionFromPrev)) return false
    if (piece.plannedArc && !fieldShown(locale, use, piece.plannedArc)) return false
  }
  return true
}

/** Drops a "no saved fields" claim for a slot that already has piece text or a planned arc. */
function dropFalseUnsavedClaims(locale: string, text: string, outline: CropAskOutlineContext): string {
  const bySlot = new Map(outline.pieces.map((piece) => [piece.slot, piece]))
  let next = text
  for (const slot of [1, 2, 3, 4] as const) {
    if (!pieceHasSavedText(bySlot.get(slot))) continue
    if (locale === 'en') {
      next = next.replace(new RegExp(`Piece\\s*${slot}\\s+has no saved fields\\s*[.;,]*`, 'gi'), '')
      continue
    }
    const cn = PIECE_CN[slot - 1]
    next = next.replace(new RegExp(`作品\\s*(?:${slot}|${cn})(?:無已儲存欄位|未有已存欄位)\\s*[；;，,。．.]*`, 'g'), '')
  }
  return next.replace(/[ \t]{2,}/g, ' ').trim()
}

/** Keeps the model's use note, then adds any saved outline field it missed. */
function ensureOutlineGroundedUse(locale: string, modelUse: string | null, outline: CropAskOutlineContext): string | null {
  let hay = dropFalseUnsavedClaims(locale, modelUse ?? '', outline)
  const extra = groundingLines(locale, outline, hay)
  if (extra.length > 0) hay = hay ? `${hay}\n${extra.join('。')}` : extra.join('。')
  if (locale === 'zh-Hant') hay = normalizeCantoneseText(hay)
  const text = cleanLine(hay).slice(0, USE_SECTION_MAX)
  if (text.length < SECTION_MIN) return null
  if (blocksAnalysisText(text) || !officialOutputOk(locale, text) || !outlineUseFollows(locale, text, outline)) return null
  return text
}

export function parseCropAskSections(raw: unknown): CropAskSections | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  if ('band' in record || 'score' in record || 'grade' in record) return null
  const seen = cleanSectionText(record.seen)
  const meaning = cleanSectionText(record.meaning)
  const use = cleanSectionText(record.use)
  if (!seen || !meaning || !use) return null
  return { seen, meaning, use }
}

function parseModelRecord(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  const start = trimmed.indexOf('{')
  const end = trimmed.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  try {
    const parsed: unknown = JSON.parse(trimmed.slice(start, end + 1))
    if (!parsed || typeof parsed !== 'object') return null
    return parsed as Record<string, unknown>
  } catch {
    return null
  }
}

export function parseCropAskModelText(raw: string): CropAskSections | null {
  const record = parseModelRecord(raw)
  if (!record) return null
  return parseCropAskSections(record)
}

/**
 * Settles the three sections against the saved outline.
 * An empty outline keeps seen and meaning, and forces the empty-state sentence into use.
 * A filled outline keeps the model's note and fills in any saved field it missed.
 */
export function acceptCropAskModel(locale: string, outline: CropAskOutlineContext, raw: string): CropAskSections | null {
  const record = parseModelRecord(raw)
  if (!record) return null
  if ('band' in record || 'score' in record || 'grade' in record) return null
  const seen = officialSection(locale, record.seen, SECTION_MAX)
  const meaning = officialSection(locale, record.meaning, SECTION_MAX)
  if (!seen || !meaning) return null
  if (!cropAskOutlineFollowable(outline)) return { seen, meaning, use: emptyUseSentence(locale) }
  const modelUse = officialSection(locale, record.use, USE_SECTION_MAX)
  const use = ensureOutlineGroundedUse(locale, modelUse, outline)
  if (!use) return null
  return { seen, meaning, use }
}

function cleanSpeculation(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const text = cleanLine(value).slice(0, SPECULATION_MAX)
  if (text.length < SPECULATION_MIN) return null
  if (blocksAnalysisText(text) || SPECULATION_FORBIDDEN.test(text)) return null
  if (/^(unknown|n\/a|none|null|pending|不詳|不详|未知)$/i.test(text)) return null
  return text
}

/** A confirmed work never keeps an estimate. An empty or unsafe estimate becomes pending. */
export function speculationForStatus(status: CropAskBackgroundStatus | null, value: unknown): string | null {
  if (status !== 'notFound' && status !== 'failed') return null
  return cleanSpeculation(value)
}

export function readModelSpeculation(raw: string, locale?: string): string | null {
  const record = parseModelRecord(raw)
  if (!record) return null
  const value = record.speculation
  const prepared = locale === 'zh-Hant' && typeof value === 'string' ? normalizeCantoneseText(value) : value
  const text = cleanSpeculation(prepared)
  if (!text) return null
  if (locale === 'zh-Hant' && !officialOutputOk(locale, text)) return null
  return text
}

export function speculationDisplay(background: CropAskBackgroundStatus | null, speculation: string | null): SpeculationDisplay {
  const text = speculationForStatus(background, speculation)
  if (background !== 'notFound' && background !== 'failed') return { kind: 'hidden' }
  if (!text) return { kind: 'pending' }
  return { kind: 'estimate', text }
}

/**
 * Confirmed background stays the meaning text alone.
 * An unconfirmed block adds the marked estimate, or the pending sentence when none was made.
 */
export function understoodBringText(input: {
  meaning: string
  background: CropAskBackgroundStatus | null
  speculation: string | null
  note: string
  pending: string
}): string {
  const display = speculationDisplay(input.background, input.speculation)
  if (display.kind === 'hidden') return input.meaning
  if (display.kind === 'pending') {
    const line = cleanLine(input.pending)
    return line ? `${input.meaning}\n\n${line}` : input.meaning
  }
  const note = cleanLine(input.note)
  const marked = note ? `${note}\n${display.text}` : display.text
  return `${input.meaning}\n\n${marked}`
}

export function teacherSectionText(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const text = cleanLine(value).slice(0, USE_SECTION_MAX)
  if (!text) return null
  return text
}

const BACKGROUND_MISS = [
  'Background check: this uploaded image was not confirmed as a known artwork that can be found online, the background search failed, or it looks like a student exercise or a private photo.',
  'In the meaning section, write the possible meaning of this reference image or cropped region from what is visible in THIS crop.',
  'If a series outline is saved, connect that meaning to the saved outline. Do not use a classroom unit title as the frame.',
  'Add a speculation field: a reasonable estimate of the likely theme, or of the meaning this crop may express, using only visual elements that are visible in THIS crop.',
  'The estimate must be specific to this crop. Do not use a generic sentence that is unrelated to the crop.',
  'Do not invent a title, an artist, a school or style attribution, or historical facts that are not visible in the crop.',
  'Do not present the estimate as a confirmed source, an artist biography, or a formal identification.',
  'If you cannot make a reasonable estimate, or the crop has too little to go on, set speculation to an empty string. Do not invent an estimate.',
].join('\n')

function backgroundClause(background: CropAskBackgroundLookup): string {
  if (background.status !== 'found') return BACKGROUND_MISS
  return [
    'Background check: web search confirmed the whole uploaded image matches a publicly listed artwork.',
    `Title: ${background.title}`,
    `Artist: ${background.artist}`,
    `Background: ${background.background}`,
    `Meaning: ${background.meaning}`,
    'In the meaning section only, add this background and this meaning, and still write about the cropped region.',
    'If a series outline is saved, connect the meaning to that outline. Do not use a classroom unit title as the frame.',
    'Do not replace this confirmed background with a reasonable estimate.',
    'Do not describe the confirmed background as only a reasonable estimate.',
    'Do not add a speculation field.',
    'The attached image for these three sections is still the cropped region only.',
    'This is learning support, not a formal identification and not a mark.',
  ].join('\n')
}

function outlineFrameClause(locale: string, outline: CropAskOutlineContext): string {
  if (!cropAskOutlineFollowable(outline)) {
    return [
      'The series outline has no saved theme, piece, medium, theme link, or progress to follow.',
      'Do not invent a theme, an artwork slot, or a course.',
      'Sections seen and meaning may still describe the cropped region and the possible meaning of the reference image.',
      `The use section must be exactly this sentence and nothing else: ${emptyUseSentence(locale)}`,
    ].join('\n')
  }
  const lines = [
    'Saved series outline fields follow. Include every saved value, and name all four piece labels below.',
    'Say how the crop can be used in the work, and how each of the four pieces applies. Planned development is a saved field. When it is present, use that text even if the title, medium, theme link, and progress are none. When both planned development and those piece fields are saved, use both. For a piece with no saved fields, name that label and do not invent a title, medium, planned development, or course.',
    'Do not write SBA or DSE next to a number.',
    'Do not invent a theme, a piece title, a medium, or a course for any field marked none.',
    `Saved theme title: ${outline.themeTitle || 'none'}`,
    `Saved theme reason: ${outline.themeWhy || 'none'}`,
    `Saved keywords: ${outline.keywords || 'none'}`,
  ]
  const bySlot = new Map(outline.pieces.map((piece) => [piece.slot, piece]))
  for (const slot of [1, 2, 3, 4] as const) {
    const label = pieceSlotLabel(locale, slot)
    const piece = bySlot.get(slot)
    if (!piece) {
      lines.push(`${label}: no saved fields. Do not invent a title, medium, theme link, progress, planned development, or course for this piece.`)
      continue
    }
    lines.push(
      `${label}: working title ${piece.workingTitle || 'none'}; medium ${piece.media || 'none'}; theme link ${piece.linkToTheme || 'none'}; progress ${piece.progressionFromPrev || 'none'}; planned development ${piece.plannedArc || 'none'}.`,
    )
  }
  return lines.join('\n')
}

export function cropAskSystem(locale: string, outline: CropAskOutlineContext, background?: CropAskBackgroundLookup): string {
  const language =
    locale === 'en'
      ? 'English'
      : locale === 'zh-Hans'
        ? 'Simplified Chinese'
        : 'Traditional Chinese (Hong Kong), in typography-clean Cantonese. Use Hong Kong Traditional characters such as \u7DA0, never the simplified form \u7EFF. Write clean Cantonese: use \u5605, \u55BA, \u53BB, and \u5C07. Do not use \u7684, \u5728, \u4F86, \u6765, \u628A, \u54EA, or \u5427.'
  const unconfirmed = background != null && background.status !== 'found'
  const reply = unconfirmed
    ? 'Reply with JSON only: {"seen":"...","meaning":"...","use":"...","speculation":"..."}'
    : 'Reply with JSON only: {"seen":"...","meaning":"...","use":"..."}'
  const base = [
    'You write a structured learning-support note about one cropped region of a student artwork.',
    'The attached image is the selected region only. Do not describe anything outside it, and do not switch to the whole artwork.',
    'The analysis frame is the series outline already saved by the student. Do not use a classroom unit title as the frame.',
    'Write three short sections:',
    '- seen: what is visible inside the region',
    '- meaning: the possible meaning of this reference image or selected region',
    '- use: how this region can be used in the student work, following the saved series outline',
    'This is learning support. It is not an official grade, not an SBA score, not a DSE score, and not a practice band.',
    'Do not assign a band or a numeric mark.',
    'Do not use four-step criticism titles. Do not invent details that are not visible.',
    `Write in ${language}.`,
    reply,
    outlineFrameClause(locale, outline),
  ].join('\n')
  if (!background) return base
  return `${base}\n${backgroundClause(background)}`
}

function normBackground(value: string): string {
  return value.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase()
}

function decodeUri(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function backgroundField(value: unknown, max: number, min: number): string | null {
  if (typeof value !== 'string') return null
  const text = cleanLine(value).slice(0, max)
  if (text.length < min || blocksAnalysisText(text)) return null
  if (/^(unknown|n\/a|none|不詳|不详|未知)$/i.test(text)) return null
  return text
}

/**
 * A known work is accepted only when search results actually name it.
 * A model title with no matching public source is treated as unconfirmed.
 */
export function readBackgroundDecision(text: string, chunks: readonly GroundingChunk[]): CropAskBackgroundLookup {
  const trimmed = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  const start = trimmed.indexOf('{')
  const end = trimmed.lastIndexOf('}')
  if (start < 0 || end <= start) return { status: 'failed' }
  let record: Record<string, unknown>
  try {
    const parsed: unknown = JSON.parse(trimmed.slice(start, end + 1))
    if (!parsed || typeof parsed !== 'object') return { status: 'failed' }
    record = parsed as Record<string, unknown>
  } catch {
    return { status: 'failed' }
  }
  if (record.known !== true) return { status: 'notFound' }
  const title = backgroundField(record.title, 120, 2)
  const artist = backgroundField(record.artist, 120, 2)
  const background = backgroundField(record.background, 400, 8)
  const meaning = backgroundField(record.meaning, 400, 8)
  if (!title || !artist || !background || !meaning) return { status: 'notFound' }
  const https = chunks.some((chunk) => /^https:\/\//i.test(chunk.uri))
  if (!https) return { status: 'notFound' }
  const needle = normBackground(title).replace(/^(the|a|an)\s+/, '')
  const hay = chunks
    .map((chunk) => normBackground(`${chunk.title} ${decodeUri(chunk.uri)}`))
    .join('\n')
  if (needle.length < 2 || !hay.includes(needle)) return { status: 'notFound' }
  return { status: 'found', title, artist, background, meaning }
}

export const CROP_ASK_USER_PROMPT =
  'The attached image is only the cropped region. Describe that region in the three sections. Follow the saved series outline from the system note. Do not use a classroom unit title as the frame. Do not award a grade.'

function backgroundStatus(value: unknown): CropAskBackgroundStatus | null {
  return value === 'found' || value === 'notFound' || value === 'failed' ? value : null
}

export async function postCropAsk(input: {
  locale: string
  outline: CropAskOutlineContext
  imageBase64: string
  sourceImageBase64?: string
  signal?: AbortSignal
  fetchImpl?: typeof fetch
}): Promise<CropAskResult> {
  const imageBase64 = input.imageBase64.replace(/\s/g, '')
  if (!imageBase64 || imageBase64.length > 2_000_000) return { ok: false, reason: 'failed' }
  const sourceImageBase64 = input.sourceImageBase64?.replace(/\s/g, '') ?? ''
  if (input.signal?.aborted) return { ok: false, reason: 'aborted' }
  const fetchImpl = input.fetchImpl ?? fetch
  const body: {
    locale: string
    outline: CropAskOutlineContext
    mime: 'image/jpeg'
    imageBase64: string
    sourceImageBase64?: string
  } = {
    locale: input.locale,
    outline: readCropAskOutline(input.outline),
    mime: 'image/jpeg',
    imageBase64,
  }
  if (sourceImageBase64 && sourceImageBase64.length <= 2_000_000) body.sourceImageBase64 = sourceImageBase64
  try {
    const res = await fetchImpl(CROP_ASK_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: input.signal,
    })
    if (input.signal?.aborted) return { ok: false, reason: 'aborted' }
    const data: unknown = await res.json().catch(() => null)
    if (res.status === 503) return { ok: false, reason: 'unavailable' }
    if (!res.ok || !data || typeof data !== 'object') return { ok: false, reason: 'failed' }
    const record = data as { ok?: unknown; band?: unknown; background?: unknown; speculation?: unknown }
    if (record.ok !== true || 'band' in record) return { ok: false, reason: 'failed' }
    const sections = parseCropAskSections(data)
    if (!sections) return { ok: false, reason: 'failed' }
    const background = backgroundStatus(record.background)
    return { ok: true, sections, background, speculation: speculationForStatus(background, record.speculation) }
  } catch (error) {
    const name = error && typeof error === 'object' && 'name' in error ? String(error.name) : ''
    if (input.signal?.aborted || name === 'AbortError') return { ok: false, reason: 'aborted' }
    return { ok: false, reason: 'unavailable' }
  }
}

function isGrade(value: unknown): value is CropAskGrade {
  return typeof value === 'string' && GRADE_SET.has(value)
}

function isDemo(value: unknown): value is CropAskDemoId {
  return typeof value === 'string' && DEMO_SET.has(value)
}

function isPhase(value: unknown): value is CropAskPhase {
  return (
    value === 'noImage' ||
    value === 'needCrop' ||
    value === 'ready' ||
    value === 'generating' ||
    value === 'pending' ||
    value === 'edited' ||
    value === 'confirmed' ||
    value === 'failed'
  )
}

function storedSections(value: unknown): CropAskSections | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  const seen = teacherSectionText(record.seen)
  const meaning = teacherSectionText(record.meaning)
  const use = teacherSectionText(record.use)
  if (!seen || !meaning || !use) return null
  return { seen, meaning, use }
}

function storedAxes(value: unknown, unitId: string): CropAskAxis[] {
  const incoming = Array.isArray(value) ? value.filter((id): id is CropAskAxis => typeof id === 'string' && AXIS_SET.has(id)) : []
  const unique = [...new Set(incoming)]
  if (unique.length === 0 || unique.length >= CROP_ASK_AXES.length) return referenceAxesForUnit(unitId)
  return unique
}

function imageUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  if (!/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value)) return null
  if (value.length > DATA_URL_MAX) return null
  return value
}

function sanitizeDraft(raw: unknown): CropAskDraft | null {
  if (!raw || typeof raw !== 'object') return null
  const item = raw as Record<string, unknown>
  const unitId = typeof item.unitId === 'string' ? item.unitId : ''
  const unitTitle = typeof item.unitTitle === 'string' ? cleanLine(item.unitTitle).slice(0, 200) : ''
  if (!UNIT_ID.test(unitId) || !unitTitle || !isGrade(item.grade)) return null
  const studentId = typeof item.studentId === 'string' ? item.studentId.trim().slice(0, 240) : ''
  if (!studentId) return null
  const demoId = item.demoId == null ? null : isDemo(item.demoId) ? item.demoId : null
  if (item.demoId != null && !demoId) return null
  const crop = normalizeCrop(item.crop as CropRect | null)
  const sections = storedSections(item.sections)
  const modelSections = storedSections(item.modelSections)
  const background = backgroundStatus(item.background)
  const speculation = speculationForStatus(background, item.speculation)
  let status: CropAskPhase = isPhase(item.status) ? item.status : 'ready'
  if (status === 'generating') status = sections ? 'pending' : crop ? 'ready' : 'needCrop'
  if ((status === 'pending' || status === 'edited' || status === 'confirmed') && !sections) status = crop ? 'ready' : 'needCrop'
  const failReason = item.failReason === 'failed' || item.failReason === 'unavailable' ? item.failReason : null
  return {
    id: `${studentId}::${unitId}`,
    unitId,
    unitTitle,
    grade: item.grade,
    studentId,
    studentKey: typeof item.studentKey === 'string' ? portfolioKey(item.studentKey) : '',
    demoId,
    imageDataUrl: imageUrl(item.imageDataUrl),
    imageClearedByUser: item.imageClearedByUser === true,
    crop,
    sections,
    modelSections,
    background,
    speculation,
    axes: storedAxes(item.axes, unitId),
    status,
    failReason,
    updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt.slice(0, 40) : '',
  }
}

export function sanitizeCropAskStore(raw: unknown): CropAskStore {
  if (!raw || typeof raw !== 'object') return emptyCropAskStore()
  const record = raw as { version?: unknown; open?: unknown; drafts?: unknown }
  if ('version' in record && record.version !== 1) return emptyCropAskStore()
  const open = record.open === true
  if (!Array.isArray(record.drafts)) return { version: 1, open, drafts: [] }
  const drafts: CropAskDraft[] = []
  const seen = new Set<string>()
  for (const row of record.drafts) {
    const draft = sanitizeDraft(row)
    if (!draft || seen.has(draft.id)) continue
    seen.add(draft.id)
    drafts.push(draft)
  }
  return { version: 1, open, drafts: drafts.slice(-12) }
}

export function displayPhase(draft: CropAskDraft | null, hasImage: boolean): CropAskPhase {
  if (!hasImage) return 'noImage'
  if (!draft) return 'needCrop'
  if (draft.status === 'generating') return 'generating'
  if (draft.status === 'failed') return 'failed'
  if (draft.status === 'pending' || draft.status === 'edited' || draft.status === 'confirmed') {
    return draft.sections && draft.crop ? draft.status : draft.crop ? 'ready' : 'needCrop'
  }
  if (!draft.crop) return 'needCrop'
  return 'ready'
}

function metaOk(meta: CropAskMeta): boolean {
  return UNIT_ID.test(meta.unitId) && cleanLine(meta.unitTitle).length > 0 && isGrade(meta.grade) && meta.studentId.trim().length > 0
}

function draftId(meta: CropAskMeta): string {
  return `${meta.studentId.trim()}::${meta.unitId}`
}

function stamp(meta: CropAskMeta): string {
  return meta.now ?? new Date().toISOString()
}

function blank(meta: CropAskMeta): CropAskDraft {
  return {
    id: draftId(meta),
    unitId: meta.unitId,
    unitTitle: cleanLine(meta.unitTitle).slice(0, 200),
    grade: meta.grade,
    studentId: meta.studentId.trim(),
    studentKey: portfolioKey(meta.studentKey),
    demoId: meta.demoId,
    imageDataUrl: null,
    imageClearedByUser: false,
    crop: null,
    sections: null,
    modelSections: null,
    background: null,
    speculation: null,
    axes: referenceAxesForUnit(meta.unitId),
    status: 'noImage',
    failReason: null,
    updatedAt: stamp(meta),
  }
}

function upsert(store: CropAskStore, draft: CropAskDraft): CropAskStore {
  const index = store.drafts.findIndex((item) => item.id === draft.id)
  const drafts = store.drafts.slice()
  if (index >= 0) drafts[index] = draft
  else drafts.push(draft)
  return { ...store, drafts }
}

function find(store: CropAskStore, meta: CropAskMeta): CropAskDraft | null {
  return store.drafts.find((item) => item.id === draftId(meta)) ?? null
}

function retitle(draft: CropAskDraft, meta: CropAskMeta): CropAskDraft {
  return {
    ...draft,
    unitTitle: cleanLine(meta.unitTitle).slice(0, 200),
    grade: meta.grade,
    studentKey: portfolioKey(meta.studentKey),
    demoId: meta.demoId,
    updatedAt: stamp(meta),
  }
}

export function findCropAskDraft(store: CropAskStore, unitId: string, studentId: string): CropAskDraft | null {
  return store.drafts.find((item) => item.unitId === unitId && item.studentId === studentId) ?? null
}

export function withCropAskOpen(store: CropAskStore, open: boolean): CropAskStore {
  if (store.open === open) return store
  return { ...store, open }
}

export function withCropAskImage(store: CropAskStore, meta: CropAskMeta, dataUrl: string, mode: 'replace' | 'keep'): CropAskStore {
  if (!metaOk(meta) || !imageUrl(dataUrl)) return store
  const current = find(store, meta) ?? blank(meta)
  if (mode === 'keep' && current.imageClearedByUser) return store
  if (mode === 'keep' && current.imageDataUrl === dataUrl) return store
  const next = retitle(current, meta)
  next.imageDataUrl = dataUrl
  next.failReason = null
  if (mode === 'replace') {
    next.imageClearedByUser = false
    next.crop = null
    next.sections = null
    next.modelSections = null
    next.background = null
    next.speculation = null
    next.status = 'needCrop'
    next.axes = referenceAxesForUnit(meta.unitId)
  }
  return upsert(store, next)
}

/** Clears the look-closely image, crop, and pending draft, and blocks a later-preview refill. */
export function withCropAskImageCleared(store: CropAskStore, meta: CropAskMeta): CropAskStore {
  if (!metaOk(meta)) return store
  const current = find(store, meta) ?? blank(meta)
  if (
    current.imageClearedByUser &&
    !current.imageDataUrl &&
    !current.crop &&
    !current.sections &&
    !current.modelSections &&
    !current.background &&
    !current.speculation &&
    !current.failReason &&
    current.status === 'noImage'
  ) {
    return store
  }
  const next = retitle(current, meta)
  next.imageDataUrl = null
  next.imageClearedByUser = true
  next.crop = null
  next.sections = null
  next.modelSections = null
  next.background = null
  next.speculation = null
  next.failReason = null
  next.status = 'noImage'
  return upsert(store, next)
}

/** Visible look-closely image. A student clear blocks the later-preview refill; a stored image still wins. */
export function cropAskShownImage(
  draft: { imageDataUrl: string | null; imageClearedByUser?: boolean } | null,
  reusedPreview: string | null,
): string | null {
  if (draft?.imageDataUrl) return draft.imageDataUrl
  if (draft?.imageClearedByUser) return null
  return reusedPreview
}

export function withCropAskCrop(store: CropAskStore, meta: CropAskMeta, crop: CropRect | null): CropAskStore {
  if (!metaOk(meta)) return store
  const current = find(store, meta)
  if (!current?.imageDataUrl) return store
  const norm = normalizeCrop(crop)
  if (!norm) return store
  if (current.crop && current.crop.x === norm.x && current.crop.y === norm.y && current.crop.w === norm.w && current.crop.h === norm.h) {
    return store
  }
  const next = retitle(current, meta)
  next.crop = norm
  next.sections = null
  next.modelSections = null
  next.background = null
  next.speculation = null
  next.status = 'ready'
  next.failReason = null
  return upsert(store, next)
}

export function withCropAskCleared(store: CropAskStore, meta: CropAskMeta): CropAskStore {
  const current = find(store, meta)
  if (!current || (!current.crop && !current.sections)) return store
  const next = retitle(current, meta)
  next.crop = null
  next.sections = null
  next.modelSections = null
  next.background = null
  next.speculation = null
  next.status = current.imageDataUrl ? 'needCrop' : 'noImage'
  next.failReason = null
  return upsert(store, next)
}

export function withCropAskGenerating(store: CropAskStore, meta: CropAskMeta): CropAskStore {
  const current = find(store, meta)
  if (!current?.imageDataUrl || !current.crop) return store
  if (current.status === 'generating' && current.failReason == null) return store
  const next = retitle(current, meta)
  next.status = 'generating'
  next.failReason = null
  return upsert(store, next)
}

export function withCropAskAnalysis(
  store: CropAskStore,
  meta: CropAskMeta,
  sections: CropAskSections,
  background: CropAskBackgroundStatus | null = null,
  speculation: string | null = null,
): CropAskStore {
  const current = find(store, meta)
  const parsed = parseCropAskSections(sections)
  if (!current?.imageDataUrl || !current.crop || !parsed) return store
  const next = retitle(current, meta)
  const status = backgroundStatus(background)
  next.sections = parsed
  next.modelSections = parsed
  next.background = status
  next.speculation = speculationForStatus(status, speculation)
  next.status = 'pending'
  next.failReason = null
  next.axes = referenceAxesForUnit(meta.unitId)
  return upsert(store, next)
}

export function withCropAskFailure(
  store: CropAskStore,
  meta: CropAskMeta,
  reason: 'failed' | 'unavailable',
  resume: CropAskPhase,
): CropAskStore {
  const current = find(store, meta)
  if (!current) return store
  const next = retitle(current, meta)
  next.failReason = reason
  const held = resume === 'pending' || resume === 'edited' || resume === 'confirmed'
  if (held && current.sections) next.status = resume
  else {
    next.status = 'failed'
    next.sections = null
    next.background = null
    next.speculation = null
  }
  return upsert(store, next)
}

export function withCropAskCancel(store: CropAskStore, meta: CropAskMeta, resume: CropAskPhase): CropAskStore {
  const current = find(store, meta)
  if (!current || current.status !== 'generating') return store
  const next = retitle(current, meta)
  if ((resume === 'pending' || resume === 'edited' || resume === 'confirmed') && current.sections) next.status = resume
  else if (current.sections && current.crop) next.status = 'pending'
  else next.status = current.crop ? 'ready' : current.imageDataUrl ? 'needCrop' : 'noImage'
  next.failReason = null
  return upsert(store, next)
}

export function withTeacherSections(store: CropAskStore, id: string, sections: CropAskSections, now?: string): CropAskStore {
  const current = store.drafts.find((item) => item.id === id)
  const seen = teacherSectionText(sections.seen)
  const meaning = teacherSectionText(sections.meaning)
  const use = teacherSectionText(sections.use)
  if (!current?.modelSections || !seen || !meaning || !use) return store
  const nextSections = { seen, meaning, use }
  const changed =
    nextSections.seen !== current.modelSections.seen ||
    nextSections.meaning !== current.modelSections.meaning ||
    nextSections.use !== current.modelSections.use
  const status: CropAskPhase = changed ? 'edited' : current.status === 'confirmed' ? 'confirmed' : 'pending'
  if (
    current.sections &&
    current.sections.seen === nextSections.seen &&
    current.sections.meaning === nextSections.meaning &&
    current.sections.use === nextSections.use &&
    current.status === status
  ) {
    return store
  }
  return upsert(store, { ...current, sections: nextSections, status, failReason: null, updatedAt: now ?? new Date().toISOString() })
}

export function withCropAskConfirmed(store: CropAskStore, id: string, now?: string): CropAskStore {
  const current = store.drafts.find((item) => item.id === id)
  if (!current?.sections) return store
  if (current.status !== 'pending' && current.status !== 'edited' && current.status !== 'confirmed') return store
  if (current.status === 'confirmed') return store
  return upsert(store, { ...current, status: 'confirmed', failReason: null, updatedAt: now ?? new Date().toISOString() })
}

export function withCropAskUnconfirmed(store: CropAskStore, id: string, now?: string): CropAskStore {
  const current = store.drafts.find((item) => item.id === id)
  if (!current || current.status !== 'confirmed' || !current.sections) return store
  const changed =
    !current.modelSections ||
    current.sections.seen !== current.modelSections.seen ||
    current.sections.meaning !== current.modelSections.meaning ||
    current.sections.use !== current.modelSections.use
  return upsert(store, {
    ...current,
    status: changed ? 'edited' : 'pending',
    updatedAt: now ?? new Date().toISOString(),
  })
}

export type CropAskReview = {
  id: string
  unitId: string
  unitTitle: string
  grade: CropAskGrade
  studentKey: string
  demoId: CropAskDemoId | null
  status: 'pending' | 'edited' | 'confirmed'
  sections: CropAskSections
  axes: CropAskAxis[]
  crop: CropRect | null
  imageDataUrl: string | null
  background: CropAskBackgroundStatus | null
  speculation: string | null
}

export function reviewDrafts(store: CropAskStore): CropAskReview[] {
  const rows: CropAskReview[] = []
  for (const draft of store.drafts) {
    if (!draft.sections) continue
    if (draft.status !== 'pending' && draft.status !== 'edited' && draft.status !== 'confirmed') continue
    rows.push({
      id: draft.id,
      unitId: draft.unitId,
      unitTitle: draft.unitTitle,
      grade: draft.grade,
      studentKey: draft.studentKey,
      demoId: draft.demoId,
      status: draft.status,
      sections: draft.sections,
      axes: draft.axes,
      crop: draft.crop,
      imageDataUrl: draft.imageDataUrl,
      background: draft.background,
      speculation: draft.speculation,
    })
  }
  return rows
}

export function pendingReviewCount(store: CropAskStore): number {
  return reviewDrafts(store).filter((row) => row.status === 'pending' || row.status === 'edited').length
}
