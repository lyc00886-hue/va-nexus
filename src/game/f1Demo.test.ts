import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { F1_QUEST_CHIP, QUEST_FORMS, questFormFromSearch } from '../lib/mapQuest.ts'
import { SOFT_GO_GRADES } from '../lib/softGoMaps.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')

const SHA = {
  'src/content/f1.json': '1e69480a58bc82bce6407a08a82d947e81d71206b7301a1f6bfc53c37f63bca6',
  'src/content/f1.zh-Hans.json': 'e7918dd044dcb921be46ae5f7a23a0d6bc88608d15edc2c6468c6b675b484dda',
  'src/content/f1.en.json': '43903f629d6ca2d657cbb92c920d166b8a1d7b7ed65d46ec6aa65752d2d64ff8',
  'src/content/map-questions/f1-quizzes.zh-Hant.json': '366062eedecf4adc1e47488b8f98cc4c77e56d805d9504f937076cb74a13a933',
  'src/content/map-questions/f1-quizzes.zh-Hans.json': '5a4b5a13cd1f254dd5ae489a81815398bc47b6d29785c7af034ac46871cf866c',
  'src/content/map-questions/f1-quizzes.en.json': '3cc4c8eeb5d23b3fc694637288a0a7fc3b059e4615e407761e31afa9a571d206',
  'src/content/f1-slides.json': '924e44a4430a376b390db9ca2ebaf6d61d4a2d90cc15c7b4d3d92e23179db53c',
} as const

const UNIT_IDS = [
  'F1-U1-LOOK-RECORD',
  'F1-U2-ELEMENTS',
  'F1-U3-APPRECIATE',
  'F1-U4-WATERCOLOUR',
  'F1-U5-COLLAGE',
  'F1-U6-PAPER-SCULPTURE',
]

const LESSON_IDS = [
  'F1-U1-L1',
  'F1-U1-L2',
  'F1-U1-L3',
  'F1-U2-L1',
  'F1-U2-L2',
  'F1-U2-L3',
  'F1-U3-L1',
  'F1-U3-L2',
  'F1-U3-L3',
  'F1-U4-L1',
  'F1-U4-L2',
  'F1-U4-L3',
  'F1-U5-L1',
  'F1-U5-L2',
  'F1-U5-L3',
  'F1-U6-L1',
  'F1-U6-L2',
  'F1-U6-L3',
]

const QUESTION_TYPES = ['mcq', 'fill', 'match', 'order', 'dualRead', 'short']

function read(path: string): string {
  return readFileSync(join(root, path), 'utf8')
}

function messages(path: string): Record<string, string> {
  return JSON.parse(read(path)) as Record<string, string>
}

type LessonFile = {
  units: {
    id: string
    coverImage: string
    lessons: {
      id: string
      coverImage: string
      cards: unknown[]
      quiz: { type: string; answer?: unknown }[]
    }[]
  }[]
}

type QuizFile = {
  lessons: Record<string, { id: string; quiz: { type: string; answer?: unknown }[] }>
}

describe('Form 1 issued pack', () => {
  it('keeps the issued lesson, quiz, and slide bytes', () => {
    for (const [path, digest] of Object.entries(SHA)) {
      const bytes = readFileSync(join(root, path))
      assert.equal(createHash('sha256').update(bytes).digest('hex'), digest, path)
    }
  })

  it('loads six units of three lessons through the same pack shape', () => {
    const packs = {
      'src/content/f1.json': 'src/content/map-questions/f1-quizzes.zh-Hant.json',
      'src/content/f1.zh-Hans.json': 'src/content/map-questions/f1-quizzes.zh-Hans.json',
      'src/content/f1.en.json': 'src/content/map-questions/f1-quizzes.en.json',
    } as const
    for (const [lessonPath, quizPath] of Object.entries(packs)) {
      const pack = JSON.parse(read(lessonPath)) as LessonFile
      const bank = JSON.parse(read(quizPath)) as QuizFile
      assert.deepEqual(
        pack.units.map((unit) => unit.id),
        UNIT_IDS,
        lessonPath,
      )
      const lessons = pack.units.flatMap((unit) => unit.lessons)
      assert.deepEqual(
        lessons.map((lesson) => lesson.id),
        LESSON_IDS,
        lessonPath,
      )
      assert.deepEqual(Object.keys(bank.lessons), LESSON_IDS, quizPath)
      for (const unit of pack.units) assert.equal(unit.coverImage, '', unit.id)
      for (const lesson of lessons) {
        assert.equal(lesson.coverImage, '', lesson.id)
        assert.equal(lesson.cards.length > 0, true, lesson.id)
        assert.deepEqual(
          lesson.quiz.map((item) => item.type),
          QUESTION_TYPES,
          lesson.id,
        )
        const order = lesson.quiz.find((item) => item.type === 'order')
        assert.ok(Array.isArray(order?.answer), lesson.id)
        for (const kind of ['dualRead', 'short'] as const) {
          const practice = lesson.quiz.find((item) => item.type === kind)
          assert.equal(practice?.answer, undefined, `${lesson.id} ${kind}`)
        }
        const bankQuiz = bank.lessons[lesson.id]
        assert.equal(bankQuiz.id, lesson.id)
        assert.equal(bankQuiz.quiz.length, lesson.quiz.length, lesson.id)
      }
    }
    const demo = read('src/game/f1Demo.ts')
    const slides = read('src/game/f1Slides.ts')
    const catalog = read('src/lib/bilingualCatalog.ts')
    assert.match(demo, /contentJson<YearFile>\('f1'\)/)
    assert.match(demo, /map-questions\/f1-quizzes/)
    assert.match(slides, /contentJson<F1SlidesFile>\('f1-slides'\)/)
    assert.match(catalog, /getF1Units/)
    assert.equal(catalog.includes('getF2Units'), false)
    assert.equal(catalog.includes('getF3Units'), false)
  })

  it('keeps six slide decks of nine cards and does not overwrite Gamma', () => {
    const pack = JSON.parse(read('src/content/f1-slides.json')) as {
      doNotOverwriteGamma: boolean
      gammaIds: Record<string, string>
      units: { id: string; gammaId: string; cards: unknown[] }[]
    }
    assert.equal(pack.doNotOverwriteGamma, true)
    assert.deepEqual(
      pack.units.map((unit) => unit.id),
      UNIT_IDS,
    )
    let cards = 0
    for (const unit of pack.units) {
      assert.equal(unit.cards.length, 9, unit.id)
      assert.equal(unit.gammaId, pack.gammaIds[unit.id], unit.id)
      cards += unit.cards.length
    }
    assert.equal(cards, 54)
    const entry = read('src/components/game/F4SlidesEntry.tsx')
    assert.match(entry, /il0yjfxm1yuw5gd/)
    assert.equal(entry.includes('l8zfpsoqhvnozku'), false)
  })

  it('keeps Form 1 chip copy, and puts the short Form 1 label on the map1 year control', () => {
    const hant = messages('src/i18n/zh-Hant.json')
    const hans = messages('src/i18n/zh-Hans.json')
    const en = messages('src/i18n/en.json')
    assert.equal(hant['map.grade.f1'], '中一')
    assert.equal(hans['map.grade.f1'], '中一')
    assert.equal(en['map.grade.f1'], 'Form 1')
    assert.equal(hant['map.chip.f1'], '中一')
    assert.equal(hans['map.chip.f1'], '中一')
    assert.equal(en['map.chip.f1'], 'Form 1')
    assert.equal(hant['map.grade.f2'], '中二')
    assert.equal(hant['map.chip.f2'], '中二')
    assert.equal(hans['map.grade.f2'], '中二')
    assert.equal(hans['map.chip.f2'], '中二')
    assert.equal(en['map.grade.f2'], 'Form 2')
    assert.equal(en['map.chip.f2'], 'Form 2')
    assert.equal(hant['map.grade.f3'], '中三')
    assert.equal(hant['map.chip.f3'], '中三')
    assert.equal(hans['map.grade.f3'], '中三')
    assert.equal(hans['map.chip.f3'], '中三')
    assert.equal(en['map.grade.f3'], 'Form 3')
    assert.equal(en['map.chip.f3'], 'Form 3')
    assert.equal(F1_QUEST_CHIP.id, 's1')
    assert.equal(F1_QUEST_CHIP.chip, 'S1')
    assert.equal(F1_QUEST_CHIP.short['zh-Hant'], '中一')
    assert.equal(F1_QUEST_CHIP.short['zh-Hans'], '中一')
    assert.equal(F1_QUEST_CHIP.short.en, 'Form 1')
    assert.equal(F1_QUEST_CHIP.name['zh-Hant'], '中一基礎')
    assert.equal(F1_QUEST_CHIP.name['zh-Hans'], '中一基础')
    assert.equal(F1_QUEST_CHIP.name.en, 'Form 1 foundations')
    assert.deepEqual([...QUEST_FORMS], ['s4', 's5', 's6', 's1', 's2', 's3'])
    assert.equal(questFormFromSearch('?ux=map1'), 's4')
    assert.equal(questFormFromSearch('?ux=map1&form=s1'), 's1')
    assert.equal(questFormFromSearch('?form=s2'), 's2')
    assert.equal(questFormFromSearch('?form=s3'), 's3')
    assert.deepEqual([...SOFT_GO_GRADES], ['all', 'f4', 'f5', 'f6'])
    const chrome = read('src/components/game/MapQuestChrome.tsx')
    const quest = read('src/components/game/MapQuest.tsx')
    const map = read('src/components/game/LearningMap.tsx')
    const steps = read('src/components/easy-read/StepPath.tsx')
    const player = read('src/components/game/LessonPlayer.tsx')
    const chip = read('src/components/game/F1QuestChip.tsx')
    const slides = read('src/components/game/F1SlidesEntry.tsx')
    assert.match(chrome, /map\.grade\.f1/)
    assert.match(chrome, /map\.grade\.f2/)
    assert.match(chrome, /map\.grade\.f3/)
    assert.equal(chrome.includes('map.chip.f1'), false)
    assert.equal(chrome.includes('中一基礎'), false)
    assert.match(quest, /form === 's1' \? getF1Units\(\)/)
    assert.equal(quest.includes('<F1QuestChip'), false)
    assert.equal(quest.includes('data-foundation-chips'), false)
    assert.match(quest, /<ClassroomSlidesFold/)
    assert.match(read('src/components/game/ClassroomSlidesFold.tsx'), /form === 's1' \? <F1SlidesEntry heading=\{false\} \/> : null/)
    assert.match(map, /getF1Units\(\)/)
    assert.match(map, /<F1QuestChip /)
    assert.match(steps, /getF1Units\(\)/)
    assert.match(player, /getF1Units\(\)/)
    assert.match(chip, /map\.chip\.f1/)
    assert.equal(chip.includes('map.grade.f1'), false)
    assert.match(slides, /f1SlidesPack\(\)/)
    assert.equal(slides.includes('gamma.app'), false)
    assert.equal(quest.includes('gamma.app'), false)
    assert.equal(hant['qtype.chip.dualRead'], '藝術評賞比較')
    assert.equal(hans['qtype.chip.dualRead'], '艺术评赏比较')
    assert.equal(en['qtype.chip.dualRead'], 'Compare works')
  })
})
