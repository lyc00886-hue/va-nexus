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
})
