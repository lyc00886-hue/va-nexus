import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  DEMO_ASSIGN_ID,
  F5_DEMO_ASSIGN_ID,
  LEARNING_WORKSHEET_ASSIGN_ID,
  MAP_HOMEWORK_FORMS,
  assignmentOnMapForm,
  assignmentsForMapForm,
} from './assignList.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')

function read(path: string): string {
  return readFileSync(join(root, path), 'utf8')
}

const NEW_HANT = {
  'hw.interactive.f4Community.title': '中四社區藝術互動式課堂',
  'hw.interactive.f4Community.open': '打開互動式課堂',
  'hw.interactive.f4Community.intro': '呢份係中四社區藝術互動式課堂，喺官方地圖上面用。',
}

const BANNED_POINTS = [
  0x7684, 0x628a, 0x5572, 0x4f86, 0x6765, 0x771e, 0x54ea, 0x754c, 0x5487, 0x5609, 0x5649, 0x95d8, 0x5728, 0x5427, 0x55f0,
  0x55ec, 0x95de, 0x564f, 0x95d0, 0x649f,
]

describe('map1 homework year split', () => {
  it('keeps official Form 4 and Form 5 rows on their years and leaves classic unfiltered', () => {
    assert.deepEqual([...MAP_HOMEWORK_FORMS], ['s1', 's2', 's3', 's4', 's5', 's6'])
    const rows = [
      { id: DEMO_ASSIGN_ID },
      { id: LEARNING_WORKSHEET_ASSIGN_ID },
      { id: F5_DEMO_ASSIGN_ID },
      { id: 'assign-local' },
    ]
    assert.deepEqual(
      assignmentsForMapForm(rows, null).map((row) => row.id),
      rows.map((row) => row.id),
    )
    assert.deepEqual(
      assignmentsForMapForm(rows, 's4').map((row) => row.id),
      [DEMO_ASSIGN_ID, LEARNING_WORKSHEET_ASSIGN_ID, 'assign-local'],
    )
    assert.deepEqual(
      assignmentsForMapForm(rows, 's5').map((row) => row.id),
      [F5_DEMO_ASSIGN_ID],
    )
    for (const form of ['s1', 's2', 's3', 's6'] as const) {
      assert.deepEqual(assignmentsForMapForm(rows, form), [])
    }
    assert.equal(assignmentOnMapForm(DEMO_ASSIGN_ID, 's4'), true)
    assert.equal(assignmentOnMapForm(DEMO_ASSIGN_ID, 's5'), false)
    assert.equal(assignmentOnMapForm(F5_DEMO_ASSIGN_ID, 's5'), true)
    assert.equal(assignmentOnMapForm('assign-local', 's1'), false)
  })

  it('locks the three new entrance lines and keeps lesson body off new official sentences', () => {
    const hant = JSON.parse(read('src/i18n/zh-Hant.json')) as Record<string, string>
    const en = JSON.parse(read('src/i18n/en.json')) as Record<string, string>
    const hans = JSON.parse(read('src/i18n/zh-Hans.json')) as Record<string, string>
    const interactive = Object.keys(hant).filter((key) => key.startsWith('hw.interactive.'))
    assert.deepEqual(interactive.sort(), Object.keys(NEW_HANT).sort())
    for (const [key, value] of Object.entries(NEW_HANT)) {
      assert.equal(hant[key], value)
      assert.equal(en[key]?.trim() !== '', true)
      assert.equal(hans[key]?.includes('\u7684'), false, key)
      assert.equal(hans[key]?.includes('\u5728'), false, key)
      for (const point of BANNED_POINTS) {
        assert.equal([...value].some((char) => char.codePointAt(0) === point), false, `${key} U+${point.toString(16)}`)
      }
    }
    assert.equal(hant['hw.student.empty'], '而家未有要交嘅功課。')
    assert.equal(hant['hw.student.emptyHint'], '老師發布功課之後，就會出現喺呢度。作品集同 SBA 實驗室仍然照舊。')
    assert.equal(hant['map.grade.f4'], '中四')
    assert.equal(hant['map.grade.f5'], '中五')
    assert.equal(hant['assign.staff.demoTitle'], '十一月：走進社區觀察課業')
    assert.equal(hant['assign.staff.f5demoTitle'], '自我、傳統同社會：課室功課')
  })

  it('splits only the map1 lists and steps through 17 slides without a board or answer field', () => {
    const student = read('src/components/HomeworkStudent.tsx')
    const quest = read('src/components/game/MapQuest.tsx')
    const classic = read('src/components/game/LearningMap.tsx')
    const room = read('src/components/game/F4CommunityInteractive.tsx')
    const publish = read('src/components/AssignmentPublish.tsx')
    const review = read('src/components/HomeworkReview.tsx')
    assert.match(student, /<HomeworkStudent splitByYear showMapEntry=\{false\} \/>/)
    assert.equal(classic.includes('splitByYear'), false)
    assert.match(classic, /<HomeworkMapEntry \/>/)
    assert.equal(quest.includes('HomeworkMapBody'), false)
    assert.match(read('src/components/game/HomeworkTab.tsx'), /HomeworkTabFace/)
    assert.equal(quest.includes('QuestYearControl'), false)
    assert.match(room, /F4_COMMUNITY_STEP_COUNT = 17/)
    assert.match(room, /slide-\$\{String\(step\)\.padStart\(2, '0'\)\}\.jpg/)
    assert.equal(room.includes('<textarea'), false)
    assert.equal(room.includes('<canvas'), false)
    assert.equal(room.includes('<input'), false)
    assert.equal(room.includes('il0yjfxm1yuw5gd'), false)
    assert.match(room, /data-soft-motion="off"/)
    assert.match(room, /#FFF9E9/)
    assert.match(room, /#0D9488/)
    assert.equal(room.includes('#0F766E'), false)
    assert.match(publish, /useMapOneShell/)
    assert.match(publish, /assignmentsForMapForm/)
    assert.match(review, /useMapOneShell/)
    assert.match(review, /assignmentsForMapForm/)
    for (let step = 1; step <= 17; step += 1) {
      const name = `public/content/f4-community-interactive/slide-${String(step).padStart(2, '0')}.jpg`
      assert.equal(existsSync(join(root, name)), true, name)
    }
    for (const file of [
      'src/components/HomeworkStudent.tsx',
      'src/components/AssignmentPublish.tsx',
      'src/components/HomeworkReview.tsx',
      'src/components/game/F4CommunityInteractive.tsx',
    ]) {
      const source = read(file)
      assert.equal(source.includes('\u7684'), false, file)
      assert.equal(source.includes('\u5728'), false, file)
      assert.equal(source.includes('SEN'), false, file)
    }
  })
})
