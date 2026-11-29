import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { QUEST_CHROME } from './mapQuest.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')

function read(path: string): string {
  return readFileSync(join(root, path), 'utf8')
}

function messages(file: string): Record<string, string> {
  return JSON.parse(read(file)) as Record<string, string>
}

const UNSELECTED = 'border-[3px] border-[#0D9488]'
const UNSELECTED_FACE = 'bg-[#E8DCBE] text-[#1E2933]'
const SELECTED_FACE = 'bg-[#0D9488] text-white'

describe('reading chip contrast and one reduce-motion name', () => {
  it('locks unselected reading chips on cream and keeps the selected teal pair', () => {
    const bar = read('src/components/game/PresentationBar.tsx')
    const aloud = read('src/components/game/ReadAloudButton.tsx')
    const staff = read('src/components/StudentPresentControl.tsx')
    for (const source of [bar, aloud, staff]) {
      assert.match(source, new RegExp(UNSELECTED.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
      assert.match(source, new RegExp(UNSELECTED_FACE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
      assert.match(source, new RegExp(SELECTED_FACE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    }
    assert.match(bar, /t\('present\.standard'\)/)
    assert.match(bar, /t\('present\.easy'\)/)
    assert.match(bar, /t\('lang\.mode\.bilingual'\)/)
    assert.match(aloud, /t\('tts\.read'\)/)
    assert.equal(bar.includes('bg-white text-[#0D9488]'), false)
    const hant = messages('src/i18n/zh-Hant.json')
    assert.equal(hant['present.standard'], '標準呈現')
    assert.equal(hant['present.easy'], '易讀呈現')
    assert.equal(hant['present.choose'], '揀呈現方式')
    assert.equal(hant['settings.reading'], '閱讀設定')
    assert.equal(hant['tts.read'], '朗讀')
    assert.equal(hant['lang.mode.bilingual'], '英中對照')
  })

  it('uses one student-facing reduce-motion name and keeps the live motion pair', () => {
    const hant = messages('src/i18n/zh-Hant.json')
    const hans = messages('src/i18n/zh-Hans.json')
    const en = messages('src/i18n/en.json')
    assert.equal(hant['support.reduceMotion'], '減少動態')
    assert.equal(hans['support.reduceMotion'], '减少动态')
    assert.equal(en['support.reduceMotion'], 'Reduce motion')
    assert.equal(hant['support.reduceMotion.desc'], '關閉閃動同過場效果')
    assert.equal(hans['support.reduceMotion.desc'], '关闭闪动和过场效果')
    assert.equal(en['support.reduceMotion.desc'], 'Turns off flashing and transition effects')
    assert.equal(QUEST_CHROME['zh-Hant'].calm, '減少動態')
    assert.equal(QUEST_CHROME['zh-Hant'].calmOn, '減少動態 · 開')
    assert.equal(QUEST_CHROME['zh-Hant'].calmOff, '減少動態 · 關')
    assert.equal(QUEST_CHROME['zh-Hans'].calm, '减少动态')
    assert.equal(QUEST_CHROME['zh-Hans'].calmOn, '减少动态 · 开')
    assert.equal(QUEST_CHROME['zh-Hans'].calmOff, '减少动态 · 关')
    assert.equal(QUEST_CHROME.en.calm, 'Reduce motion')
    assert.equal(QUEST_CHROME.en.calmOn, 'Reduce motion · on')
    assert.equal(QUEST_CHROME.en.calmOff, 'Reduce motion · off')
    assert.equal(QUEST_CHROME.en.calmNote, 'Reduce motion on · bubble stays still')
    assert.equal(hant['map.motion.off'], '動態：關')
    assert.equal(hant['map.motion.on'], '動態：開')
    assert.equal(en['map.motion.off'], 'Motion: Off')
    assert.equal(en['map.motion.on'], 'Motion: On')
    assert.equal(hans['map.motion.off'], '动态：关')
    assert.equal(hans['map.motion.on'], '动态：开')
    assert.equal(hant['settings.soundMotion'], '音效同動效')
    assert.equal(hant['mode.adhd.hint'], '專注支援：專注模式、減少動畫')
    const label = hant['support.reduceMotion']
    for (const cp of [0x7684, 0x628a, 0x5572, 0x4f86, 0x6765, 0x771e, 0x54ea, 0x754c, 0x5487, 0x5609, 0x5649]) {
      assert.equal(label.includes(String.fromCodePoint(cp)), false, cp.toString(16))
    }
  })

  it('writes both reduce-motion controls from the same flag and leaves official motion off', () => {
    const header = read('src/components/Header.tsx')
    const panel = read('src/components/SenSettingsPanel.tsx')
    const stats = read('src/components/game/MapQuestChrome.tsx')
    const drawer = header.slice(header.indexOf('function QuestSettingsDrawer'), header.indexOf('export function Header'))
    assert.match(drawer, /checked=\{settings\.reduceMotion\}/)
    assert.match(drawer, /setCalm\(next\)/)
    assert.match(drawer, /update\('reduceMotion', next\)/)
    assert.match(panel, /setCalm\(v\)/)
    assert.match(panel, /update\('reduceMotion', v\)/)
    assert.match(header, /setCalm\(settings\.reduceMotion\)/)
    assert.match(stats, /settings\.reduceMotion \?/)
    assert.match(stats, /\{chrome\.calm\}/)
    assert.match(read('src/game/softMotion.ts'), /SOUND_MOTION_DEFAULT = false/)
    assert.match(read('src/lib/readingSettings.ts'), /reduceMotion: false/)
    assert.match(read('src/lib/readingSettings.ts'), /soundMotion: false/)
    assert.match(read('src/index.css'), /#FFF9E9/)
    assert.match(read('src/index.css'), /#0D9488/)
  })
})
