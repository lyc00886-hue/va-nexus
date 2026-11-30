import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  QUEST_CHROME_FOLD_MQ,
  QUEST_CHROME_FOLD_PX,
  questChromeStartsFolded,
  stepQuestChromeFold,
  type QuestChromeFoldStep,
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

  it('keeps the year picker outside the homework card in both fold states', () => {
    const quest = read('src/components/game/MapQuest.tsx')
    const chrome = read('src/components/game/MapQuestChrome.tsx')
    const hant = JSON.parse(read('src/i18n/zh-Hant.json')) as Record<string, string>
    const en = JSON.parse(read('src/i18n/en.json')) as Record<string, string>
    const switches = quest.match(/<QuestSectionSwitch/g) ?? []
    assert.equal(switches.length, 1)
    const plateAt = quest.indexOf('data-quest-grade-plate')
    const chromeAt = quest.indexOf('data-quest-chrome=')
    const titleAt = quest.indexOf('<BiKey name="hw.student.title" />')
    const underAt = quest.indexOf('data-quest-under')
    assert.ok(plateAt > 0 && chromeAt > plateAt && titleAt > chromeAt && underAt > titleAt)
    const homeworkCard = quest.slice(chromeAt, underAt)
    assert.equal(homeworkCard.includes('QuestSectionSwitch'), false)
    assert.equal(homeworkCard.includes('data-quest-grade-plate'), false)
    assert.equal(homeworkCard.includes('data-quest-grades'), false)
    const foldedAt = quest.indexOf('{folded ? (')
    const openAt = quest.indexOf(') : (', foldedAt)
    assert.ok(foldedAt > chromeAt && openAt > foldedAt)
    const foldedBranch = quest.slice(foldedAt, openAt)
    const openBranch = quest.slice(openAt, underAt)
    assert.equal(foldedBranch.includes('QuestSectionSwitch'), false)
    assert.equal(openBranch.includes('QuestSectionSwitch'), false)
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
    assert.equal(chrome.includes('map.grade.f1'), false)
    assert.equal(chrome.includes('map.grade.f2'), false)
    assert.equal(chrome.includes('map.grade.f3'), false)
    assert.match(chrome, /map\.grade\.f4/)
    assert.match(chrome, /map\.grade\.f5/)
    assert.match(chrome, /map\.grade\.f6/)
    assert.equal(hant['map.gradeLabel'], '年級')
    assert.equal(hant['map.grade.f4'], '中四')
    assert.equal(hant['map.grade.f5'], '中五')
    assert.equal(hant['map.grade.f6'], '中六')
    assert.equal(hant['hw.student.title'], '要交嘅功課')
    assert.equal(en['map.gradeLabel'], 'Year')
    assert.equal(en['map.grade.f4'], 'Form 4')
    assert.equal(en['map.grade.f5'], 'Form 5')
    assert.equal(en['map.grade.f6'], 'Form 6')
    assert.equal(en['hw.student.title'], 'Homework to hand in')
  })
})
