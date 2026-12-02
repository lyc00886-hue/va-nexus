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

describe('map1 slides, homework tab, and step headings', () => {
  it('adds only the two homework tab keys and leaves mapEntry unchanged', () => {
    const hant = messages('src/i18n/zh-Hant.json')
    const hans = messages('src/i18n/zh-Hans.json')
    const en = messages('src/i18n/en.json')
    assert.equal(hant['tab.homework'], '要交嘅功課')
    assert.equal(hant['tab.homework.short'], '功課')
    assert.equal(hant['tab.homework'], hant['hw.student.title'])
    assert.equal(hant['hw.student.mapEntry'], '由學習地圖入嚟睇要交嘅功課。底欄唔另加分頁。')
    assert.equal(hans['tab.homework'], '要交的功课')
    assert.equal(hans['tab.homework.short'], '功课')
    assert.equal(en['tab.homework'], 'Homework to hand in')
    assert.equal(en['tab.homework'], en['hw.student.title'])
    for (const value of [hant['tab.homework'], hant['tab.homework.short']]) {
      for (const point of [0x7684, 0x5487, 0x95d8, 0x5728]) {
        assert.equal([...value].some((char) => char.codePointAt(0) === point), false)
      }
    }
  })

  it('keeps one map1 slides fold and leaves the classic year list alone', () => {
    const quest = read('src/components/game/MapQuest.tsx')
    const fold = read('src/components/game/ClassroomSlidesFold.tsx')
    const year = read('src/components/game/F4YearList.tsx')
    assert.match(quest, /<ClassroomSlidesFold/)
    assert.equal((quest.match(/<ClassroomSlidesFold/g) ?? []).length, 1)
    assert.equal(quest.includes('hw.student.mapEntry'), false)
    assert.equal(quest.includes('HomeworkMap'), false)
    assert.match(fold, /lesson\.slides\.label/)
    assert.equal(fold.includes('map.track.'), false)
    assert.match(year, /<F4SlidesEntry \/>/)
    assert.match(year, /<IssuedSlidesEntry/)
  })

  it('puts homework after practice on map1 only', () => {
    const sidebar = read('src/components/Sidebar.tsx')
    const app = read('src/App.tsx')
    const shell = sidebar.slice(sidebar.indexOf('function tabsOnShell'), sidebar.indexOf('export function Sidebar'))
    assert.match(shell, /if \(!mapOne\) return tabs/)
    assert.match(shell, /id !== 'achievements'/)
    assert.match(shell, /HOMEWORK_TAB/)
    assert.match(app, /activeTab === 'homework' && mapOne/)
    assert.match(app, /tab === 'homework' && !mapOne \? 'map'/)
    assert.equal(app.includes('HomeworkStudent'), false)
  })

  it('follows live quest units on map1 step mode and keeps classic track tabs', () => {
    const steps = read('src/components/easy-read/StepPath.tsx')
    const headings = steps.slice(steps.indexOf('function StepYearHeadings'), steps.indexOf('export function StepMap'))
    assert.match(headings, /unit\.title/)
    assert.equal(headings.includes('STEP_BAND'), false)
    assert.equal(headings.includes('map.band.'), false)
    assert.equal(steps.includes('data-step-island'), false)
    assert.equal(headings.includes('map.track.'), false)
    assert.equal(headings.includes('map.train.'), false)
    assert.match(steps, /yearUnitsFor/)
    assert.match(steps, /map\.track\.history/)
    assert.match(steps, /mapOne && yearUnits/)
  })
})
