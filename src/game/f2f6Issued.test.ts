import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { F1_QUEST_CHIP, F2_QUEST_CHIP, F3_QUEST_CHIP } from '../lib/mapQuest.ts'
import { SOFT_GO_GRADES } from '../lib/softGoMaps.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
const PACK = join(root, 'src/content/issued/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s6')
const NOTICE = '呢份係內容修正草稿嘅學生面文案，尚未簽發。原片未改。'
const UNMOUNTED = ['met-42440.jpg', 'met-435887.jpg', 'met-45682.jpg', 'met-459214.jpg']
const HELD_GAMMA = ['mxit4u0i3an20jq', 'il0yjfxm1yuw5gd']

function read(path: string) {
  return readFileSync(join(root, path), 'utf8')
}

describe('issued Form 2–6 s6 pack', () => {
  it('matches SHA256SUMS 49/49, including every images/pd file', () => {
    const sumsFile = readFileSync(join(PACK, 'SHA256SUMS.txt'))
    assert.equal(createHash('sha256').update(sumsFile).digest('hex'), '0ac64c71afceb37f555f25f25e5f007ff7c496090458048e7268ff3cb43d1557')
    assert.equal(sumsFile.length, 4631)
    const sums = sumsFile.toString('utf8').trim().split('\n')
    assert.equal(sums.length, 49)
    let pd = 0
    for (const line of sums) {
      const splitAt = line.indexOf('  ')
      const digest = line.slice(0, splitAt)
      const rel = line.slice(splitAt + 2)
      if (rel.startsWith('images/pd/')) pd += 1
      const body = readFileSync(join(PACK, rel))
      assert.equal(createHash('sha256').update(body).digest('hex'), digest, rel)
    }
    assert.equal(pd, 20)
  })

  it('keeps the unsigned draft notice out of student-facing JSON', () => {
    const names = readdirSync(PACK, { recursive: true }).map(String)
    const student = names.filter(
      (name) =>
        name.endsWith('.json') &&
        (name.startsWith('slides/') || name.startsWith('map-lessons/') || name.startsWith('map-questions/') || name === 'F2-F3-CHIPS.json'),
    )
    assert.equal(student.length, 23)
    for (const name of student) {
      assert.equal(readFileSync(join(PACK, name), 'utf8').includes(NOTICE), false, name)
    }
  })

  it('ships 18 decks and 339 cards, and does not overwrite Gamma originals', () => {
    const slides = JSON.parse(readFileSync(join(PACK, 'slides/f2-f6-in-scope-slides.json'), 'utf8')) as {
      doNotOverwriteGamma: boolean
      units: { id: string; gammaId: string; doNotOverwriteGamma: boolean; cards: { role?: string; 'zh-Hant'?: string[] }[] }[]
    }
    assert.equal(slides.doNotOverwriteGamma, true)
    assert.equal(slides.units.length, 18)
    let cards = 0
    for (const unit of slides.units) {
      assert.equal(unit.doNotOverwriteGamma, true, unit.id)
      assert.equal(HELD_GAMMA.includes(unit.gammaId), false, unit.id)
      const title = unit.cards.find((card) => card.role === 'title')
      assert.equal(title?.['zh-Hant']?.length, 3, unit.id)
      cards += unit.cards.length
    }
    assert.equal(cards, 339)
    const entry = read('src/components/game/F4SlidesEntry.tsx')
    assert.match(entry, /il0yjfxm1yuw5gd/)
    assert.equal(read('src/components/game/IssuedSlidesEntry.tsx').includes('gamma.app'), false)
  })

  it('mounts student art and leaves the four Met files off the student UI', () => {
    for (const name of UNMOUNTED) {
      assert.equal(existsSync(join(PACK, 'images/pd', name)), true, name)
      assert.equal(existsSync(join(root, 'public/images/pd', name)), false, name)
    }
    assert.equal(existsSync(join(root, 'public/images/pd/met-370468.jpg')), true)
    assert.equal(existsSync(join(root, 'public/images/frames/student-sketch-frame.png')), true)
    const image = read('src/game/issuedPackImage.ts')
    for (const name of UNMOUNTED) assert.match(image, new RegExp(name))
  })

  it('keeps Form 2 and Form 3 chip copy on the classic map, and short year labels on map1', () => {
    assert.deepEqual([...SOFT_GO_GRADES], ['all', 'f4', 'f5', 'f6'])
    assert.equal(F1_QUEST_CHIP.id, 's1')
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
    const chrome = read('src/components/game/MapQuestChrome.tsx')
    assert.match(chrome, /map\.grade\.f2/)
    assert.match(chrome, /map\.grade\.f3/)
    assert.match(chrome, /map\.grade\.f4/)
    assert.equal(chrome.includes('中二基礎'), false)
    assert.equal(chrome.includes('中三基礎'), false)
    const quest = read('src/components/game/MapQuest.tsx')
    const map = read('src/components/game/LearningMap.tsx')
    assert.equal(quest.includes('<F1QuestChip'), false)
    assert.equal(quest.includes('<F2F3QuestChips'), false)
    assert.match(map, /<F1QuestChip /)
    assert.match(map, /<F2F3QuestChips /)
    assert.match(quest, /form === 's2' \? getF2Units\(\)/)
    assert.match(quest, /form === 's3' \? getF3Units\(\)/)
    assert.match(map, /form === 's2'/)
    assert.match(map, /getF2Units\(\)/)
    assert.match(map, /getF3Units\(\)/)
    assert.match(read('src/components/game/LessonPlayer.tsx'), /getF2Units\(\)/)
    const grades = read('src/lib/softGoMaps.ts')
    assert.equal(grades.includes("'f2'"), false)
    assert.equal(grades.includes("'f3'"), false)
  })

  it('keeps Form 4 unit 2 paused and Form 4 unit 3 lessons 3 and 4 on the live hold', () => {
    const live = JSON.parse(read('src/content/f4-demo.json')) as {
      units: { id: string; lessons: { id?: string; status?: string; cards?: unknown }[] }[]
    }
    const unit2 = live.units.find((unit) => unit.id === 'F4-U2-DRAW-DESIGN')
    assert.equal(unit2?.lessons.length, 0)
    const unit3 = live.units.find((unit) => unit.id === 'F4-U3-COMMUNITY')
    for (const id of ['F4-U3-L3', 'F4-U3-L4']) {
      const lesson = unit3?.lessons.find((item) => item.id === id)
      assert.equal(lesson?.status, 'already-live-official', id)
      assert.equal(lesson?.cards, undefined, id)
    }
    const issued = JSON.parse(readFileSync(join(PACK, 'map-lessons/f4-in-scope.json'), 'utf8')) as {
      units: { id: string }[]
    }
    assert.deepEqual(
      issued.units.map((unit) => unit.id),
      ['F4-U1-ORIENT', 'F4-U4-SELF-RESEARCH', 'F4-U5-ART-HIST', 'F4-U6-THEME-SEEDS'],
    )
    assert.equal(JSON.stringify(issued).includes('F4-U3-L3'), false)
  })

  it('records the licenceNote residual and the homemade dual-read label without rewriting them', () => {
    const f4 = readFileSync(join(PACK, 'map-lessons/f4-in-scope.json'), 'utf8')
    assert.equal(f4.includes('for this content-fix draft'), true)
    const f5 = readFileSync(join(PACK, 'map-lessons/f5-u1.json'), 'utf8')
    const f6 = readFileSync(join(PACK, 'map-lessons/f6-u1.json'), 'utf8')
    assert.match(f5, /\/content\/learning-map-illustrations\/f5-dualread\//)
    assert.match(f6, /\/content\/learning-map-illustrations\/f6-dualread\//)
    assert.match(f5, /自制/)
    assert.match(f6, /自制/)
    const hant = JSON.parse(read('src/i18n/zh-Hant.json')) as Record<string, string>
    assert.equal(hant['qtype.chip.dualRead'], '藝術評賞比較')
  })
})
