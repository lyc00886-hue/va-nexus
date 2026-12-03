import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { questIslandBox, questLabelBox, questPathLayout, questSceneBox, withPathChestLane } from './questPathLayout.ts'
import { emptyOutline, withPieceText, withPortfolio, withPieceStatus } from './sbaSeriesOutline.ts'
import { sbaAdviceFromOutline } from './sbaAdvice.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
const SHORT = { 1: '作品 1', 2: '作品 2', 3: '作品 3', 4: '作品 4' } as const

function overlaps(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
  margin = 4,
) {
  return !(a.x + a.w + margin <= b.x || b.x + b.w + margin <= a.x || a.y + a.h + margin <= b.y || b.y + b.h + margin <= a.y)
}

describe('series outline advice', () => {
  it('uses only the empty sentence when the outline has nothing to follow', () => {
    assert.deepEqual(sbaAdviceFromOutline(emptyOutline(), SHORT), { kind: 'empty' })
    assert.deepEqual(sbaAdviceFromOutline(null, SHORT), { kind: 'empty' })
    const hant = JSON.parse(readFileSync(join(root, 'src/i18n/zh-Hant.json'), 'utf8')) as Record<string, string>
    assert.equal(hant['cropask.sbaAdvice.title'], '跟系列大綱嘅應用意見')
    assert.equal(
      hant['cropask.sbaAdvice.lead'],
      '跟你已存喺系列大綱嘅資料，下面畀意見話呢張參考圖或上傳圖可以點樣用喺作品。',
    )
    assert.equal(
      hant['cropask.sbaAdvice.disclaimer'],
      '呢度只係學習支援同校內參考，唔係文憑試校本評核正式成績，亦唔係學校分數。AI 唔會評正式分。',
    )
    assert.equal(
      hant['cropask.sbaAdvice.empty'],
      '系列大綱暫時未有可跟嘅資料。你可先去作品集填主題或作品 1 至 4，再返嚟睇意見。呢度唔會另造一套課程。',
    )
    assert.equal(hant['cropask.sbaAdvice.theme'], '已存主題：{themeTitle}')
    assert.equal(
      hant['cropask.sbaAdvice.apply'],
      '可考慮將呢張圖用喺{piece}，對齊你寫低嘅主題連繫，同埋已記低嘅媒介同進度。呢度只係意見參考，唔當正式評分。',
    )
    assert.equal(hant['cropask.title'], '局部觀察')
    assert.equal(hant['sen.title'], '顯示同閱讀設定')
    assert.equal(hant['portfolio.section.outline'], '系列大綱')
  })

  it('quotes saved theme and piece slots without inventing a piece name', () => {
    const themed = withPortfolio(emptyOutline(), 'themeTitle', '教室角落')
    assert.deepEqual(sbaAdviceFromOutline(themed, SHORT), {
      kind: 'ready',
      themeTitle: '教室角落',
      pieces: [],
    })
    const withWhy = withPortfolio(emptyOutline(), 'themeWhy', '想再睇')
    assert.equal(sbaAdviceFromOutline(withWhy, SHORT).kind, 'ready')
    if (sbaAdviceFromOutline(withWhy, SHORT).kind === 'ready') {
      assert.equal(sbaAdviceFromOutline(withWhy, SHORT).kind === 'ready' && sbaAdviceFromOutline(withWhy, SHORT).themeTitle, '')
    }
    let state = withPieceText(emptyOutline(), 1, 'media', '水彩')
    state = withPieceText(state, 1, 'linkToTheme', '窗光')
    state = withPieceStatus(state, 3, 'inProgress')
    const advice = sbaAdviceFromOutline(state, { 1: '作品 1', 3: '作品 3' })
    assert.deepEqual(advice, {
      kind: 'ready',
      themeTitle: '',
      pieces: [
        { slot: 1, shortName: '作品 1' },
        { slot: 3, shortName: '作品 3' },
      ],
    })
    assert.equal(sbaAdviceFromOutline(state, {}).kind, 'empty')
    const arcOnly = withPortfolio(emptyOutline(), 'arc1', '測試作品一發展')
    assert.deepEqual(sbaAdviceFromOutline(arcOnly, SHORT), {
      kind: 'ready',
      themeTitle: '',
      pieces: [{ slot: 1, shortName: '作品 1：測試作品一發展' }],
    })
    let both = withPortfolio(emptyOutline(), 'arc1', '測試作品一發展')
    both = withPieceText(both, 1, 'workingTitle', '第一幅窗')
    const named = sbaAdviceFromOutline(both, SHORT)
    assert.equal(named.kind, 'ready')
    if (named.kind === 'ready') assert.deepEqual(named.pieces, [{ slot: 1, shortName: '作品 1' }])
  })
})

describe('path chest lane', () => {
  it('keeps the chest and celebrate card off islands on a phone-width Form 1 path', () => {
    for (const celebrate of [false, true]) {
      for (const width of [360, 390, 960]) {
        const layout = questPathLayout(6, 236, 124, width)
        const lane = withPathChestLane(layout, 2, celebrate)
        const boxes = [lane.marker, lane.celebrate].filter((box): box is NonNullable<typeof box> => box != null)
        assert.equal(boxes.length, celebrate ? 2 : 1)
        for (let index = 0; index < lane.layout.points.length; index++) {
          const point = lane.layout.points[index]
          const island = questIslandBox(point, lane.layout.width)
          const label = questLabelBox(point, lane.layout.width)
          const scene = questSceneBox(index, point, lane.layout.width)
          for (const box of boxes) {
            assert.equal(overlaps(box, island), false, `island ${index} w ${width} celebrate ${celebrate}`)
            assert.equal(overlaps(box, label), false, `label ${index} w ${width} celebrate ${celebrate}`)
            if (index !== 0) assert.equal(overlaps(box, scene), false, `scene ${index} w ${width} celebrate ${celebrate}`)
          }
        }
      }
    }
  })
})
