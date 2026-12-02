import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  QUEST_CHROME_AWAY_PX,
  QUEST_CHROME_FOLD_MQ,
  QUEST_CHROME_FOLD_PX,
  QUEST_CHROME_SHOW_PX,
  questChromeRailsOff,
  questChromeStartsAway,
  questChromeStartsFolded,
  stepQuestChromeFold,
  stepQuestChromePlate,
  type QuestChromeFoldStep,
  type QuestChromePlateStep,
} from './questChromeFold.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')

function read(path: string): string {
  return readFileSync(join(root, path), 'utf8')
}

function step(over: Partial<QuestChromeFoldStep> = {}) {
  return stepQuestChromeFold({
    scrollY: 0,
    delta: 0,
    folded: false,
    foldable: true,
    openedAt: -1,
    now: 1_000,
    settleUntil: 0,
    ...over,
  })
}

function plate(over: Partial<QuestChromePlateStep> = {}) {
  return stepQuestChromePlate({
    scrollY: QUEST_CHROME_FOLD_PX + 40,
    delta: 0,
    folded: true,
    foldable: true,
    away: false,
    acc: 0,
    now: 1_000,
    settleUntil: 0,
    ...over,
  })
}

describe('quest chrome fold', () => {
  it('folds a phone or iPad card after a downward scroll and keeps desktop open', () => {
    assert.equal(step({ scrollY: 4, delta: 4 }).folded, false)
    assert.equal(step({ scrollY: QUEST_CHROME_FOLD_PX - 1, delta: 12 }).folded, false)
    assert.equal(step({ scrollY: QUEST_CHROME_FOLD_PX, delta: 8 }).folded, true)
    assert.equal(step({ scrollY: 400, delta: -20, folded: true }).folded, true)
    assert.equal(step({ scrollY: 400, delta: 20, folded: true }).folded, true)
    assert.equal(step({ scrollY: 400, delta: 40, foldable: false }).folded, false)
    assert.equal(step({ scrollY: 240, delta: 30, openedAt: 220 }).folded, false)
    assert.equal(step({ scrollY: 220 + QUEST_CHROME_FOLD_PX, delta: 12, openedAt: 220 }).folded, true)
    assert.equal(step({ scrollY: 400, delta: 40, openedAt: Number.POSITIVE_INFINITY }).folded, false)
    assert.equal(step({ scrollY: 80, delta: 40, now: 100, settleUntil: 500 }).folded, false)
    assert.equal(questChromeStartsFolded(0, true), false)
    assert.equal(questChromeStartsFolded(QUEST_CHROME_FOLD_PX, true), true)
    assert.equal(questChromeStartsFolded(400, false), false)
    assert.match(QUEST_CHROME_FOLD_MQ, /max-width:\s*1279px/)
    assert.match(QUEST_CHROME_FOLD_MQ, /pointer:\s*coarse/)
  })

  it('keeps the thin control on the existing homework title and leaves the live card in place', () => {
    const quest = read('src/components/game/MapQuest.tsx')
    const student = read('src/components/HomeworkStudent.tsx')
    const css = read('src/index.css')
    const hant = JSON.parse(read('src/i18n/zh-Hant.json')) as Record<string, string>
    assert.match(quest, /data-quest-sticky="controls"/)
    assert.match(quest, /data-quest-chrome=\{folded \? 'folded' : 'open'\}/)
    assert.match(quest, /data-quest-chrome-toggle="expand"/)
    assert.match(quest, /<BiKey name="hw\.student\.title" \/>/)
    assert.match(quest, /stepQuestChromeFold/)
    assert.equal(quest.includes('transition-transform'), false)
    assert.equal(quest.includes('animate-'), false)
    assert.ok(quest.indexOf('<HomeworkMapSticky />') < quest.indexOf('<HomeworkMapInviteButton />'))
    assert.ok(quest.indexOf('<HomeworkMapInviteButton />') < quest.indexOf('data-quest-path="illustrated"'))
    assert.ok(quest.indexOf('<HomeworkMapBody />') < quest.indexOf('data-quest-path="illustrated"'))
    assert.equal(quest.slice(quest.indexOf('data-quest-follow')).includes('<HomeworkMap'), false)
    assert.match(student, /if \(joined\) return null/)
    assert.match(quest, /data-quest-bottom-clearance/)
    assert.match(quest, /pb-32/)
    assert.match(css, /\.quest-map-sticky\s*\{[^}]*position:\s*sticky/s)
    assert.match(css, /padding-bottom:\s*calc\(11rem \+ env\(safe-area-inset-bottom, 0px\)\)/)
    assert.equal(hant['hw.student.title'], '要交嘅功課')
    assert.equal(hant['class.student.inviteTitle'], '用邀請碼加入')
    assert.equal(hant['map.motion.off'], '動態：關')
    assert.equal(hant['map.motion.on'], '動態：開')
    assert.equal(quest.includes('SEN'), false)
    assert.equal(questChromeStartsFolded(0, true), false)
  })

  it('keeps the year control on the top bar and outside the homework card', () => {
    const quest = read('src/components/game/MapQuest.tsx')
    const chrome = read('src/components/game/MapQuestChrome.tsx')
    const header = read('src/components/Header.tsx')
    const hant = JSON.parse(read('src/i18n/zh-Hant.json')) as Record<string, string>
    const en = JSON.parse(read('src/i18n/en.json')) as Record<string, string>
    assert.equal(quest.includes('QuestSectionSwitch'), false)
    assert.equal(quest.includes('QuestYearControl'), false)
    assert.equal(quest.includes('data-quest-grade-plate'), false)
    assert.equal(quest.includes('data-foundation-chips'), false)
    assert.equal(quest.includes('F1QuestChip'), false)
    assert.equal(quest.includes('F2F3QuestChips'), false)
    const chromeAt = quest.indexOf('data-quest-chrome=')
    const titleAt = quest.indexOf('<BiKey name="hw.student.title" />')
    const underAt = quest.indexOf('data-quest-under')
    assert.ok(chromeAt > 0 && titleAt > chromeAt && underAt > titleAt)
    const homeworkCard = quest.slice(chromeAt, underAt)
    assert.equal(homeworkCard.includes('QuestYearControl'), false)
    assert.equal(homeworkCard.includes('data-quest-grades'), false)
    assert.equal(homeworkCard.includes('map.grade'), false)
    const foldedAt = quest.indexOf('{folded ? (')
    const openAt = quest.indexOf(') : (', foldedAt)
    assert.ok(foldedAt > chromeAt && openAt > foldedAt)
    const foldedBranch = quest.slice(foldedAt, openAt)
    const openBranch = quest.slice(openAt, underAt)
    assert.equal(foldedBranch.includes('QuestYearControl'), false)
    assert.equal(openBranch.includes('QuestYearControl'), false)
    const expandAt = foldedBranch.indexOf('data-quest-chrome-toggle="expand"')
    const expandEnd = foldedBranch.indexOf('</button>', expandAt)
    const expandButton = foldedBranch.slice(expandAt, expandEnd)
    assert.match(expandButton, /hw\.student\.title/)
    assert.equal(expandButton.includes('map.grade'), false)
    assert.equal(foldedBranch.includes('MapVersionToggle'), false)
    assert.equal(foldedBranch.includes('QuestMotionButton'), false)
    assert.equal(foldedBranch.includes('HomeworkMapInviteButton'), false)
    assert.match(openBranch, /<HomeworkMapSticky/)
    assert.match(openBranch, /<HomeworkMapInviteButton/)
    assert.match(openBranch, /<MapVersionToggle/)
    assert.match(openBranch, /<QuestMotionButton/)
    assert.ok(openBranch.indexOf('<MapVersionToggle') < openBranch.indexOf('<QuestMotionButton'))
    assert.match(header, /<QuestYearControl \/>/)
    assert.match(header, /<QuestTrophyButton \/>/)
    assert.match(header, /data-platform-header/)
    assert.equal(header.includes('data-quest-grade-plate'), false)
    const drawer = header.slice(header.indexOf('function QuestSettingsDrawer'), header.indexOf('export function Header'))
    assert.equal(drawer.includes('QuestYearControl'), false)
    assert.equal(drawer.includes('QuestTrophyButton'), false)
    for (const key of ['map.grade.f1', 'map.grade.f2', 'map.grade.f3', 'map.grade.f4', 'map.grade.f5', 'map.grade.f6']) {
      assert.match(chrome, new RegExp(key.replaceAll('.', '\\.')))
    }
    assert.equal(chrome.includes('中一基礎'), false)
    assert.equal(chrome.includes('中二基礎'), false)
    assert.equal(chrome.includes('中三基礎'), false)
    assert.match(chrome, /data-quest-year-control="folded"/)
    assert.match(chrome, /data-quest-year-control="open"/)
    assert.match(chrome, /map\.grade\.expand/)
    assert.match(chrome, /map\.grade\.collapse/)
    assert.match(chrome, /<Trophy /)
    assert.equal(chrome.includes('Award'), false)
    assert.match(chrome, /aria-label=\{t\('tab\.achievements'\)\}/)
    const sidebar = read('src/components/Sidebar.tsx')
    assert.match(sidebar, /id: 'achievements'/)
    assert.match(sidebar, /tab\.id !== 'achievements'/)
    assert.match(sidebar, /useMapOneShell/)
    const classic = read('src/components/game/LearningMap.tsx')
    assert.match(classic, /data-foundation-chips/)
    assert.match(classic, /<F1QuestChip /)
    assert.equal(classic.includes('QuestYearControl'), false)
    assert.equal(hant['map.gradeLabel'], '年級')
    assert.equal(hant['map.grade.f1'], '中一')
    assert.equal(hant['map.grade.f2'], '中二')
    assert.equal(hant['map.grade.f3'], '中三')
    assert.equal(hant['map.grade.f4'], '中四')
    assert.equal(hant['map.grade.f5'], '中五')
    assert.equal(hant['map.grade.f6'], '中六')
    assert.equal(hant['map.grade.expand'], '展開年級')
    assert.equal(hant['map.grade.collapse'], '收起年級')
    assert.equal(hant['hw.student.title'], '要交嘅功課')
    assert.equal(en['map.gradeLabel'], 'Year')
    assert.equal(en['map.grade.f4'], 'Form 4')
    assert.equal(en['map.grade.f5'], 'Form 5')
    assert.equal(en['map.grade.f6'], 'Form 6')
    assert.equal(en['map.grade.expand'], 'Expand year')
    assert.equal(en['map.grade.collapse'], 'Collapse year')
    assert.equal(en['hw.student.title'], 'Homework to hand in')
  })

  it('tucks the year picker and the folded bar together, and drops the parent rails', () => {
    assert.equal(plate({ delta: QUEST_CHROME_AWAY_PX - 1 }).away, false)
    assert.equal(plate({ delta: QUEST_CHROME_AWAY_PX - 1 }).acc, QUEST_CHROME_AWAY_PX - 1)
    const tucked = plate({ delta: 8, acc: QUEST_CHROME_AWAY_PX - 8 })
    assert.equal(tucked.away, true)
    assert.equal(tucked.acc, 0)
    assert.equal(plate({ delta: 20, away: true }).away, true)
    assert.equal(plate({ delta: -(QUEST_CHROME_SHOW_PX - 1), away: true }).away, true)
    assert.equal(plate({ delta: -QUEST_CHROME_SHOW_PX, away: true }).away, false)
    assert.equal(plate({ scrollY: QUEST_CHROME_FOLD_PX - 1, delta: 80, away: true }).away, false)
    assert.equal(plate({ folded: false, delta: 80, away: true }).away, false)
    assert.equal(plate({ foldable: false, delta: 80, away: true }).away, false)
    assert.equal(plate({ delta: 80, now: 100, settleUntil: 500, away: true }).away, false)
    assert.equal(questChromeStartsAway(0, true), false)
    assert.equal(questChromeStartsAway(QUEST_CHROME_FOLD_PX + QUEST_CHROME_AWAY_PX - 1, true), false)
    assert.equal(questChromeStartsAway(QUEST_CHROME_FOLD_PX + QUEST_CHROME_AWAY_PX, true), true)
    assert.equal(questChromeStartsAway(400, false), false)
    assert.equal(questChromeRailsOff(QUEST_CHROME_FOLD_PX - 1, true), false)
    assert.equal(questChromeRailsOff(QUEST_CHROME_FOLD_PX, true), true)
    assert.equal(questChromeRailsOff(400, false), false)

    const quest = read('src/components/game/MapQuest.tsx')
    const css = read('src/index.css')
    assert.match(quest, /stepQuestChromePlate/)
    assert.match(quest, /questChromeRailsOff/)
    assert.match(quest, /data-quest-plate=\{away \? 'away' : 'shown'\}/)
    assert.match(quest, /data-quest-rails=\{railsOff \? 'off' : 'on'\}/)
    assert.match(quest, /railsOff \? 'rounded-none border-transparent' : 'rounded-\[1\.75rem\] border-\[#0D9488\]'/)
    assert.match(quest, /inert=\{away \|\| undefined\}/)
    const stickyAt = quest.indexOf('data-quest-sticky="controls"')
    const chromeAt = quest.indexOf('data-quest-chrome=')
    assert.ok(stickyAt > 0 && stickyAt < chromeAt)
    assert.equal(quest.includes('data-quest-grade-plate'), false)
    const stickyTag = quest.slice(stickyAt, chromeAt)
    assert.match(stickyTag, /data-quest-plate=\{away \? 'away' : 'shown'\}/)
    assert.equal(quest.includes('transition-transform'), false)
    assert.equal(quest.includes('translateY'), false)
    assert.match(css, /\.quest-map-sticky\[data-quest-plate='away'\]\s*\{[^}]*transform:\s*translateY\(-100%\)/s)
    assert.match(css, /\.quest-map-sticky\[data-quest-plate='away'\]\s*\{[^}]*visibility:\s*hidden/s)
    assert.match(css, /\.quest-map-sticky\[data-quest-plate='away'\]\s*\{[^}]*pointer-events:\s*none/s)
    assert.doesNotMatch(css, /\.quest-map-sticky\[data-quest-plate='away'\]\s*\{[^}]*transition/s)
    assert.match(css, /\.quest-map-sticky\s*\{[^}]*position:\s*sticky/s)
  })
})
