import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { QUEST_CHROME, pathChestCopy } from './mapQuest.ts'
import {
  GOAL_STAR_CTA,
  GOAL_STAR_SUB,
  GOAL_STAR_TITLE,
  midPathChestAfter,
  midPathChestPoint,
  pathChestAwardKey,
  showGoalStar,
  unitGoalsDone,
} from './goalReward.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')

const STAR = {
  en: {
    'reward.star': 'You earned a star',
    'reward.star.sub': 'Goal complete',
  },
  'zh-Hant': {
    'reward.star': '你攞到一粒星',
    'reward.star.sub': '目標完成',
  },
  'zh-Hans': {
    'reward.star': '你拿到一颗星',
    'reward.star.sub': '目标完成',
  },
} as const

const KEEP = {
  en: {
    'mascot.chest': 'Open it!',
    'mascot.chest.reward': '+10 learning points',
    'mascot.chest.cta': 'Open',
    'mascot.chest.skip': 'Later',
    'celebrate.soft': 'Nice work!',
    'celebrate.soft.sub': 'Lesson done',
    'celebrate.soft.cta': 'Next lesson',
    'tray.correct.cta': 'Continue',
  },
  'zh-Hant': {
    'mascot.chest': '開箱！',
    'mascot.chest.reward': '＋10 學習點',
    'mascot.chest.cta': '開箱',
    'mascot.chest.skip': '稍後',
    'celebrate.soft': '做得好！',
    'celebrate.soft.sub': '這一課完成',
    'celebrate.soft.cta': '下一課',
    'tray.correct.cta': '繼續',
  },
  'zh-Hans': {
    'mascot.chest': '开箱！',
    'mascot.chest.reward': '＋10 学习点',
    'mascot.chest.cta': '开箱',
    'mascot.chest.skip': '稍后',
    'celebrate.soft': '做得好！',
    'celebrate.soft.sub': '这一课完成',
    'celebrate.soft.cta': '下一课',
    'tray.correct.cta': '继续',
  },
} as const

/** New zh-Hant student text. 眞 (U+771E) is forbidden; 真 (U+771F) is not in this set. 吇 is U+5487. */
const FORBIDDEN = ['\u7684', '\u628A', '\u5572', '\u4F86', '\u6765', '\u771E', '\u54EA', '\u754C', '\u5487']

function read(path: string): string {
  return readFileSync(join(root, path), 'utf8')
}

function messages(file: string): Record<string, string> {
  return JSON.parse(read(file)) as Record<string, string>
}

describe('goal star and mid-path chest', () => {
  it('adds only the two new star lines and keeps the chest and celebrate lines', () => {
    const files = {
      en: 'src/i18n/en.json',
      'zh-Hant': 'src/i18n/zh-Hant.json',
      'zh-Hans': 'src/i18n/zh-Hans.json',
    } as const
    for (const locale of Object.keys(files) as (keyof typeof files)[]) {
      const bag = messages(files[locale])
      for (const [key, value] of Object.entries(STAR[locale])) {
        assert.equal(bag[key], value, `${locale} ${key}`)
      }
      for (const [key, value] of Object.entries(KEEP[locale])) {
        assert.equal(bag[key], value, `${locale} ${key}`)
      }
    }
    const hantStar = STAR['zh-Hant']['reward.star']
    assert.equal(hantStar.codePointAt(1), 0x651e)
    for (const value of Object.values(STAR['zh-Hant'])) {
      for (const ch of FORBIDDEN) assert.equal(value.includes(ch), false, `${value} ${ch}`)
    }
    assert.equal(GOAL_STAR_TITLE, 'reward.star')
    assert.equal(GOAL_STAR_SUB, 'reward.star.sub')
    assert.equal(GOAL_STAR_CTA, 'tray.correct.cta')
  })

  it('shows one star only after a goal has passed, and puts one chest in the middle', () => {
    assert.equal(showGoalStar(true), true)
    assert.equal(showGoalStar(false), false)
    assert.equal(midPathChestAfter(0), null)
    assert.equal(midPathChestAfter(1), null)
    assert.equal(midPathChestAfter(2), 0)
    assert.equal(midPathChestAfter(5), 2)
    assert.equal(midPathChestAfter(7), 3)
    assert.deepEqual(midPathChestPoint({ x: 10, y: 0 }, { x: 30, y: 100 }), { x: 20, y: 62 })
    assert.equal(unitGoalsDone([], () => true), false)
    assert.equal(unitGoalsDone(['a', 'b'], (id) => id === 'a'), false)
    assert.equal(unitGoalsDone(['a', 'b'], () => true), true)
    assert.equal(pathChestAwardKey('F4-U4'), 'path-chest:F4-U4')
    const face = pathChestCopy()
    assert.equal(face.name['zh-Hant'], '單元寶箱')
    assert.equal(face.name['zh-Hans'], '单元宝箱')
    assert.equal(face.name.en, 'Unit chest')
    assert.equal(face.status['zh-Hant'], QUEST_CHROME['zh-Hant'].chestReady)
    assert.equal(face.status['zh-Hant'], '完成可開')
    assert.equal(face.status.en, 'Opens when done')
  })

  it('wires the star to a passed map lesson and the chest onto the path', () => {
    const quest = read('src/components/game/MapQuest.tsx')
    const player = read('src/components/game/LessonPlayer.tsx')
    const reward = read('src/components/game/GoalReward.tsx')
    assert.match(quest, /goalStar/)
    assert.match(quest, /midPathChestAfter/)
    assert.match(quest, /PathChestMarker/)
    assert.match(quest, /PathChestCelebrate/)
    assert.match(player, /goalStar && showGoalStar\(outcome\.passed\)/)
    assert.match(player, /<GoalStar/)
    assert.match(reward, /data-testid="reward-star"/)
    assert.match(reward, /data-testid="reward-star-cta"/)
    assert.match(reward, /data-testid="path-chest-open"/)
    assert.match(reward, /data-testid="path-chest-skip"/)
    assert.match(reward, /GOAL_STAR_CTA/)
    assert.match(reward, /mascot\.chest\.reward/)
    assert.match(reward, /data-reward-motion="off"/)
    assert.match(reward, /data-reward-motion=\{play \? 'on' : 'off'\}/)
    assert.match(reward, /MAP_ICONS\.chestCelebrating/)
    assert.match(reward, /MAP_ICONS\.chestOpenable/)
    assert.match(reward, /SOFT_EVENTS\.chestOpen/)
    assert.equal(reward.includes('animate-'), false)
    assert.equal(reward.includes('XP'), false)
    assert.equal(reward.includes('奪星'), false)
    assert.equal(reward.includes('celebrate.soft'), false)
    assert.equal(player.includes('reward.star.cta'), false)
  })
})
