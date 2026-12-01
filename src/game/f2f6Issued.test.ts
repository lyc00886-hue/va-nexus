import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { learningMapAssetPath } from './f4Media.ts'
import { F2_QUEST_CHIP, F3_QUEST_CHIP, QUEST_FORMS } from '../lib/mapQuest.ts'
import { SOFT_GO_GRADES } from '../lib/softGoMaps.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
const packRoot = 'src/content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s5'
const UNMOUNTED = ['met-42440.jpg', 'met-435887.jpg', 'met-45682.jpg', 'met-459214.jpg']

function read(path: string): string {
  return readFileSync(join(root, path), 'utf8')
}

function messages(path: string): Record<string, string> {
  return JSON.parse(read(path)) as Record<string, string>
}

describe('Form 2 to Form 6 issued pack', () => {
  it('keeps the issued pack byte-identical, 49 of 49', () => {
    const sums = read(`${packRoot}/SHA256SUMS.txt`)
    assert.equal(createHash('sha256').update(readFileSync(join(root, `${packRoot}/SHA256SUMS.txt`))).digest('hex'), '90b554c3679b86e5796bd46dd46094ddfbe7f141e2799f685df2d1f78e815281')
    const lines = sums.split('\n').filter((line) => line.trim().length > 0)
    assert.equal(lines.length, 49)
    for (const line of lines) {
      const [digest, name] = line.split(/\s+/)
      const bytes = readFileSync(join(root, packRoot, name))
      assert.equal(createHash('sha256').update(bytes).digest('hex'), digest, name)
      if (name.startsWith('images/') && !UNMOUNTED.some((file) => name.endsWith(file))) {
        const served = readFileSync(join(root, 'public', name))
        assert.equal(createHash('sha256').update(served).digest('hex'), digest, `public ${name}`)
      }
    }
    for (const file of UNMOUNTED) {
      assert.equal(readFileSync(join(root, packRoot, 'images/pd', file)).length > 0, true, file)
      assert.equal(existsSync(join(root, 'public/images/pd', file)), false, file)
    }
    const banks = {
      'map-lessons/f2.json': 'map-questions/f2-f3-quizzes.zh-Hant.json',
      'map-lessons/f2.zh-Hans.json': 'map-questions/f2-f3-quizzes.zh-Hans.json',
      'map-lessons/f2.en.json': 'map-questions/f2-f3-quizzes.en.json',
      'map-lessons/f3.json': 'map-questions/f2-f3-quizzes.zh-Hant.json',
      'map-lessons/f3.zh-Hans.json': 'map-questions/f2-f3-quizzes.zh-Hans.json',
      'map-lessons/f3.en.json': 'map-questions/f2-f3-quizzes.en.json',
      'map-lessons/f4-in-scope.json': 'map-questions/f4-f6-in-scope-quizzes.zh-Hant.json',
      'map-lessons/f4-in-scope.zh-Hans.json': 'map-questions/f4-f6-in-scope-quizzes.zh-Hans.json',
      'map-lessons/f4-in-scope.en.json': 'map-questions/f4-f6-in-scope-quizzes.en.json',
      'map-lessons/f5-u1.json': 'map-questions/f4-f6-in-scope-quizzes.zh-Hant.json',
      'map-lessons/f5-u1.zh-Hans.json': 'map-questions/f4-f6-in-scope-quizzes.zh-Hans.json',
      'map-lessons/f5-u1.en.json': 'map-questions/f4-f6-in-scope-quizzes.en.json',
      'map-lessons/f6-u1.json': 'map-questions/f4-f6-in-scope-quizzes.zh-Hant.json',
      'map-lessons/f6-u1.zh-Hans.json': 'map-questions/f4-f6-in-scope-quizzes.zh-Hans.json',
      'map-lessons/f6-u1.en.json': 'map-questions/f4-f6-in-scope-quizzes.en.json',
    } as const
    for (const [lessonName, quizName] of Object.entries(banks)) {
      const year = JSON.parse(read(`${packRoot}/${lessonName}`)) as { units: { lessons: { id: string }[] }[] }
      const bank = JSON.parse(read(`${packRoot}/${quizName}`)) as { lessons: Record<string, { id: string }> }
      for (const lesson of year.units.flatMap((unit) => unit.lessons)) {
        assert.equal(bank.lessons[lesson.id]?.id, lesson.id, `${quizName} ${lesson.id}`)
      }
    }
  })

  it('serves issued lesson images and leaves four Met files unmounted', () => {
    assert.equal(learningMapAssetPath('images/pd/met-370468.jpg'), '/images/pd/met-370468.jpg')
    assert.equal(learningMapAssetPath('images/frames/classroom-object-frame.png'), '/images/frames/classroom-object-frame.png')
    for (const file of UNMOUNTED) assert.equal(learningMapAssetPath(`images/pd/${file}`), undefined, file)
    assert.equal(learningMapAssetPath('/content/learning-map-illustrations/f5-dualread/F5-U1-L1.png'), '/content/learning-map-illustrations/f5-dualread/F5-U1-L1.png')
    const slides = JSON.parse(read(`${packRoot}/slides/f2-f6-in-scope-slides.json`)) as {
      doNotOverwriteGamma: boolean
      units: { id: string; gammaId: string; doNotOverwriteGamma: boolean; cards: unknown[] }[]
    }
    assert.equal(slides.doNotOverwriteGamma, true)
    assert.equal(slides.units.length, 18)
    assert.equal(slides.units.reduce((sum, unit) => sum + unit.cards.length, 0), 339)
    for (const unit of slides.units) {
      assert.equal(unit.doNotOverwriteGamma, true, unit.id)
      assert.equal(unit.gammaId === 'il0yjfxm1yuw5gd' || unit.gammaId === 'mxit4u0i3an20jq', false, unit.id)
    }
  })

  it('adds Form 2 and Form 3 chips and leaves the year buttons on Form 4 to Form 6', () => {
    const hant = messages('src/i18n/zh-Hant.json')
    const hans = messages('src/i18n/zh-Hans.json')
    const en = messages('src/i18n/en.json')
    assert.equal(hant['map.grade.f2'], '中二')
    assert.equal(hans['map.grade.f2'], '中二')
    assert.equal(en['map.grade.f2'], 'Form 2')
    assert.equal(hant['map.chip.f2'], '中二')
    assert.equal(hans['map.chip.f2'], '中二')
    assert.equal(en['map.chip.f2'], 'Form 2')
    assert.equal(hant['map.grade.f3'], '中三')
    assert.equal(hans['map.grade.f3'], '中三')
    assert.equal(en['map.grade.f3'], 'Form 3')
    assert.equal(hant['map.chip.f3'], '中三')
    assert.equal(hans['map.chip.f3'], '中三')
    assert.equal(en['map.chip.f3'], 'Form 3')
    assert.equal(F2_QUEST_CHIP.id, 's2')
    assert.equal(F2_QUEST_CHIP.chip, 'S2')
    assert.equal(F2_QUEST_CHIP.name['zh-Hant'], '中二基礎')
    assert.equal(F2_QUEST_CHIP.name['zh-Hans'], '中二基础')
    assert.equal(F2_QUEST_CHIP.name.en, 'Form 2 foundations')
    assert.equal(F3_QUEST_CHIP.id, 's3')
    assert.equal(F3_QUEST_CHIP.chip, 'S3')
    assert.equal(F3_QUEST_CHIP.name['zh-Hant'], '中三基礎')
    assert.equal(F3_QUEST_CHIP.name['zh-Hans'], '中三基础')
    assert.equal(F3_QUEST_CHIP.name.en, 'Form 3 foundations')
    assert.deepEqual([...QUEST_FORMS], ['s4', 's5', 's6', 's1', 's2', 's3'])
    assert.deepEqual([...SOFT_GO_GRADES], ['all', 'f4', 'f5', 'f6'])
    const chrome = read('src/components/game/MapQuestChrome.tsx')
    const grades = read('src/components/game/ClassicGrades.tsx')
    const quest = read('src/components/game/MapQuest.tsx')
    const map = read('src/components/game/LearningMap.tsx')
    const steps = read('src/components/easy-read/StepPath.tsx')
    const player = read('src/components/game/LessonPlayer.tsx')
    const f2 = read('src/components/game/F2QuestChip.tsx')
    const f3 = read('src/components/game/F3QuestChip.tsx')
    const slides = read('src/components/game/InScopeSlidesEntry.tsx')
    const entry = read('src/components/game/F4SlidesEntry.tsx')
    assert.equal(chrome.includes('map.grade.f2'), false)
    assert.equal(chrome.includes('map.grade.f3'), false)
    assert.equal(chrome.includes('map.chip.f2'), false)
    assert.equal(grades.includes('map.grade.f2'), false)
    assert.equal(grades.includes('map.chip.f3'), false)
    assert.match(quest, /form === 's2' \? getF2Units\(\)/)
    assert.match(quest, /form === 's3' \? getF3Units\(\)/)
    assert.match(quest, /<F2QuestChip /)
    assert.match(quest, /<F3QuestChip /)
    assert.match(map, /getF2Units\(\)/)
    assert.match(map, /getF3Units\(\)/)
    assert.match(steps, /getF2Units\(\)/)
    assert.match(player, /getF2Units\(\)/)
    assert.match(f2, /map\.chip\.f2/)
    assert.equal(f2.includes('map.grade.f2'), false)
    assert.match(f3, /map\.chip\.f3/)
    assert.equal(f3.includes('map.grade.f3'), false)
    assert.match(slides, /issuedSlidesPack\(\)/)
    assert.equal(slides.includes('gamma.app'), false)
    assert.equal(entry.includes('il0yjfxm1yuw5gd'), true)
    assert.equal(hant['qtype.chip.dualRead'], '藝術評賞比較')
    assert.equal(hans['qtype.chip.dualRead'], '艺术评赏比较')
    assert.equal(en['qtype.chip.dualRead'], 'Compare works')
    const ui = [quest, map, steps, player, f2, f3, slides, entry].join('\n')
    for (const id of ['42440', '435887', '45682', '459214']) assert.equal(ui.includes(id), false, id)
  })
})
