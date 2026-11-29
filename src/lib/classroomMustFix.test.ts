import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')

function read(path: string): string {
  return readFileSync(join(root, path), 'utf8')
}

function messages(path: string): Record<string, string> {
  return JSON.parse(read(path)) as Record<string, string>
}

const NEW_KEYS = {
  'settings.advanced': {
    'zh-Hant': '深層設定',
    en: 'Advanced settings',
    'zh-Hans': '深层设置',
  },
  'ach.reset.warn': {
    'zh-Hant': '呢個動作會清走呢部裝置上嘅所有學習進度，而且唔可以復原。',
    en: 'This will clear all learning progress on this device. It cannot be undone.',
    'zh-Hans': '这个动作会清走这台设备上全部学习进度，而且不可以复原。',
  },
  'ach.reset.confirmAgain': {
    'zh-Hant': '再確定一次：真係要清除本機進度？',
    en: 'Confirm again: clear progress on this device?',
    'zh-Hans': '再确定一次：真要清除本机进度？',
  },
} as const

const FORBIDDEN = [0x7684, 0x628a, 0x5572, 0x4f86, 0x6765, 0x771e, 0x54ea, 0x754c, 0x5487, 0x55f0]

describe('classroom must-fix before the map demo', () => {
  it('locks the three new strings and keeps the live reset label', () => {
    const hant = messages('src/i18n/zh-Hant.json')
    const hans = messages('src/i18n/zh-Hans.json')
    const en = messages('src/i18n/en.json')
    const overrides = messages('src/i18n/zh-Hans.overrides.json')
    for (const [key, copy] of Object.entries(NEW_KEYS)) {
      assert.equal(hant[key], copy['zh-Hant'], key)
      assert.equal(en[key], copy.en, key)
      assert.equal(hans[key], copy['zh-Hans'], key)
      assert.equal(overrides[key], copy['zh-Hans'], key)
      for (const cp of FORBIDDEN) {
        assert.equal([...hant[key]].some((ch) => ch.codePointAt(0) === cp), false, `${key} U+${cp.toString(16)}`)
      }
    }
    assert.equal([...hant['ach.reset.confirmAgain']].some((ch) => ch.codePointAt(0) === 0x771f), true)
    assert.equal(hant['ach.reset'], '清除本機進度')
    assert.equal(en['ach.reset'], 'Clear progress on this device')
    assert.equal(hans['ach.reset'], '清除本机进度')
    assert.equal(hant['ach.resetConfirm'], '確定清除呢部裝置上嘅所有學習進度？')
    assert.equal(hant['hw.student.title'], '要交嘅功課')
    assert.equal(hant['class.student.inviteTitle'], '用邀請碼加入')
    assert.equal(hant['class.student.joinWithCode'], '用邀請碼加入')
    assert.equal(hant['sba.delete.cancel'], '取消')
    assert.equal(en['sba.delete.cancel'], 'Cancel')
  })

  it('moves clear-progress into advanced settings and requires two steps', () => {
    const achievements = read('src/components/game/Achievements.tsx')
    const panel = read('src/components/SenSettingsPanel.tsx')
    const reset = read('src/components/ResetDeviceProgress.tsx')
    assert.equal(achievements.includes('ach.reset'), false)
    assert.equal(achievements.includes('resetGame'), false)
    assert.equal(achievements.includes('confirm('), false)
    assert.match(achievements, /ach\.gameSettings/)
    assert.match(achievements, /ach\.syncNote/)
    assert.match(panel, /<ResetDeviceProgress \/>/)
    assert.match(reset, /settings\.advanced/)
    assert.match(reset, /ach\.reset\.warn/)
    assert.match(reset, /ach\.reset\.confirmAgain/)
    assert.match(reset, /ach\.resetConfirm/)
    assert.match(reset, /sba\.delete\.cancel/)
    assert.match(reset, /if \(step === 'warn'\) \{\s*setStep\('confirm'\)\s*return\s*\}/)
    assert.match(reset, /if \(step !== 'confirm'\) return\s*resetGame\(\)/)
    assert.equal(reset.includes('password'), false)
    assert.equal(reset.includes('OTP'), false)
    assert.equal(reset.includes('雲端'), false)
    assert.equal(/SEN|diagnosis|medical/i.test(reset), false)
  })

  it('puts homework at the top of the map and keeps invite off the path once joined', () => {
    const quest = read('src/components/game/MapQuest.tsx')
    const student = read('src/components/HomeworkStudent.tsx')
    const sticky = quest.indexOf('<HomeworkMapSticky />')
    const inviteButton = quest.indexOf('<HomeworkMapInviteButton />')
    const body = quest.indexOf('<HomeworkMapBody />')
    const invite = quest.indexOf('<HomeworkMapInvite />')
    const path = quest.indexOf('data-quest-path="illustrated"')
    const follow = quest.indexOf('data-quest-follow')
    assert.ok(sticky >= 0 && sticky < path)
    assert.ok(inviteButton >= 0 && inviteButton < path)
    assert.ok(body >= 0 && body < path)
    assert.ok(invite >= 0 && invite < path)
    assert.match(student, /if \(joined \|\| !inviteOpen\) return null/)
    assert.equal(quest.slice(follow).includes('<HomeworkMap'), false)
    assert.match(student, /if \(joined\) return null/)
    assert.match(student, /joined \? null : <ClassInviteJoin \/>/)
    assert.match(student, /data-hw-place="top"/)
    assert.match(student, /hw\.student\.title/)
    assert.equal(student.includes('class.student.inviteTitle') === false || student.includes("t('class.student.inviteTitle')"), true)
  })

  it('adds phone clearance under the map so the bottom bar can clear the last node', () => {
    const quest = read('src/components/game/MapQuest.tsx')
    const css = read('src/index.css')
    assert.match(quest, /data-quest-bottom-clearance/)
    assert.match(quest, /pb-32/)
    assert.match(quest, /pathWidth < 768 \? 96 : 0/)
    assert.match(css, /data-quest-bottom-clearance/)
    assert.match(css, /padding-bottom:\s*calc\(11rem \+ env\(safe-area-inset-bottom, 0px\)\)/)
    assert.match(css, /\[data-quest-node\][\s\S]*scroll-margin-bottom:\s*calc\(6\.5rem \+ env\(safe-area-inset-bottom, 0px\)\)/)
    assert.match(css, /#root:has\(\[data-quest-map\]\) nav\.map-one-chrome[\s\S]*background-color:\s*#fff9e9/)
  })
})
