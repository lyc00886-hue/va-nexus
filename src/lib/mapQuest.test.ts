import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  QUEST_CHROME,
  QUEST_COLORS,
  QUEST_SECTIONS,
  questActiveId,
  questCalmFromStored,
  questFormFromSearch,
  questLane,
  questMotionPlay,
  questMotionPrefFromStored,
  questNodes,
  questUnitFace,
  questUnits,
  questXpMoves,
  withQuestForm,
} from './mapQuest.ts'
import {
  questBand,
  questCurrentIndex,
  questLabelBox,
  questNodeFramed,
  questNodeProgress,
  questLabelSpan,
  questPathLayout,
  questPathSpacing,
  questSceneBox,
} from './questPathLayout.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')

const PLATES: Record<string, string> = {
  '01-map-home-declutter.png': '57498df014b9',
  '02-unit-banner-nodes.png': '42bc5a79d6a2',
  '03-header-drawer-lesson-popover.png': '04b8f296b1ba',
}

const BANNED = [
  '真題',
  '真题',
  '奪星',
  '夺星',
  '競技場',
  '竞技场',
  '大魔王',
  '護盾',
  '护盾',
  '3★',
  'SEN',
  'Soft',
  '火焰',
  '稍後開放',
  '稍后开放',
  '揀地圖',
  '打开地图',
  '地圖一開即見',
  '單元微關',
  '地圖底距',
  '參觀',
  '博物馆',
  '博物館',
  '故宮',
  '虛白齋',
  'hearts',
  'gems',
  'claim',
  'HKEAA',
  '考評局',
  '考评局',
]

function read(path: string): string {
  return readFileSync(join(root, path), 'utf8')
}

describe('quest map structure', () => {
  it('locks 3 sections, 5 units, 4 nodes, and a chest on every fourth node', () => {
    assert.equal(QUEST_SECTIONS.length, 3)
    assert.deepEqual(
      QUEST_SECTIONS.map((section) => section.chip),
      ['S4', 'S5', 'S6'],
    )
    const units = questUnits()
    const nodes = questNodes()
    assert.equal(units.length, 15)
    assert.equal(nodes.length, 60)
    for (const unit of units) {
      assert.equal(unit.nodes.length, 4)
      assert.equal(unit.nodes[3].chest, true)
      assert.deepEqual(
        unit.nodes.slice(0, 3).map((node) => node.chest),
        [false, false, false],
      )
    }
    assert.equal(units[0].color, QUEST_COLORS.teal)
    assert.equal(units[0].color, '#0D9488')
    assert.equal(units[1].color, '#D97706')
    assert.equal(units[2].color, '#4F46E5')
    assert.equal(units[3].color, '#E11D48')
    assert.equal(units[4].color, '#7C3AED')
    assert.equal(units[0].code, 'S4-U1')
    assert.equal(units[0].title['zh-Hant'].includes('視覺眼睛開光'), true)
    assert.equal(units[0].nodes[0].name['zh-Hant'], '表象描述')
    assert.equal(units[0].nodes[3].name['zh-Hant'], '單元寶箱')
    assert.equal(questActiveId(QUEST_SECTIONS[0]), 's4-u1-n1')
    assert.deepEqual([0, 1, 2, 3].map(questLane), [22, 50, 78, 50])
    assert.equal(QUEST_SECTIONS[0].units.length, 5)
    assert.equal(QUEST_SECTIONS[1].units.length, 5)
    assert.equal(QUEST_SECTIONS[2].units.length, 5)
    const face = questUnitFace(QUEST_SECTIONS[0].units[0], 'zh-Hant')
    assert.equal(face.title, '視覺眼睛開光')
    assert.equal(face.subtitle, '費德曼四步同詞彙')
    assert.equal(questUnitFace(QUEST_SECTIONS[0].units[1], 'zh-Hant').title, '素描 · 美感 · 設計思維')
    assert.equal(questUnitFace(QUEST_SECTIONS[0].units[1], 'zh-Hant').subtitle, '')
    const s5 = QUEST_SECTIONS[1].units[0].title['zh-Hant']
    assert.equal(s5, '唔係美感 · 評賞加深')
    assert.equal(s5.codePointAt(0), 0x5514)
  })

  it('keeps the student-safe names and leaves visit nodes out', () => {
    const blob = JSON.stringify({ QUEST_SECTIONS, QUEST_CHROME })
    assert.equal(QUEST_SECTIONS[0].name['zh-Hant'], '中四築基')
    assert.equal(QUEST_SECTIONS[1].name['zh-Hant'], '中五實戰')
    assert.equal(QUEST_SECTIONS[2].name['zh-Hant'], '中六練習')
    assert.match(blob, /SBA 實驗室/)
    assert.match(blob, /應試練習場/)
    assert.match(blob, /藝術評賞比較/)
    assert.equal(QUEST_CHROME['zh-Hant'].startXp, '開始 +10 XP')
    assert.equal(QUEST_CHROME['zh-Hant'].streak, '連勝')
    assert.equal(QUEST_CHROME['zh-Hant'].inspiration, '靈感')
    for (const banned of BANNED) assert.equal(blob.includes(banned), false, banned)
    assert.equal(/field trip|museum/i.test(blob), false)
  })

  it('defaults the year to S4 and keeps the start bubble still', () => {
    assert.equal(questFormFromSearch('?ux=map1'), 's4')
    assert.equal(questFormFromSearch('?form=s6'), 's6')
    assert.equal(questFormFromSearch('?form=shop'), 's4')
    const query = withQuestForm('?ux=map1&island=history', 's5')
    const params = new URLSearchParams(query.slice(1))
    assert.equal(params.get('ux'), 'map1')
    assert.equal(params.get('form'), 's5')
    assert.equal(params.get('island'), 'history')
    assert.equal(withQuestForm('?ux=map1&form=s6', 's4'), '?ux=map1')
    assert.equal(questCalmFromStored(null), true)
    assert.equal(questCalmFromStored('1'), true)
    assert.equal(questCalmFromStored('0'), false)
    assert.equal(questXpMoves(), false)
  })

  it('keeps the scout plates by hash and off the student surface', () => {
    const dir = 'public/content/learning-map-illustrations/soft-scout/map1-declutter-2611'
    for (const [file, prefix] of Object.entries(PLATES)) {
      const buf = readFileSync(join(root, dir, file))
      assert.equal(createHash('sha256').update(buf).digest('hex').slice(0, 12), prefix, file)
    }
    const surface = [
      'src/components/game/MapQuest.tsx',
      'src/components/game/MapQuestChrome.tsx',
      'src/components/Header.tsx',
      'src/components/game/LearningMap.tsx',
    ]
      .map(read)
      .join('\n')
    assert.match(surface, /pb-32/)
    assert.match(surface, /data-quest-path="illustrated"/)
    assert.match(surface, /data-quest-entry="path"/)
    assert.match(surface, /data-quest-xp="static"/)
    assert.match(surface, /data-quest-slot="empty"/)
    assert.match(surface, /data-quest-drawer/)
    assert.match(surface, /data-quest-gear/)
    assert.match(surface, /map\.grade\.f4/)
    assert.match(surface, /map\.grade\.f5/)
    assert.match(surface, /map\.grade\.f6/)
    assert.equal(read('src/components/game/MapQuest.tsx').includes('otter-map-idle'), false)
    assert.equal(surface.includes('{item.chip}'), false)
    assert.equal(surface.includes('{current.chip}'), false)
    assert.equal(surface.includes('animate-bounce'), false)
    assert.equal(surface.includes('strokeWidth="16"'), false)
    assert.equal(surface.includes('data-illu-legend'), false)
    assert.equal(surface.includes('data-island-chip'), false)
    assert.equal(surface.includes('map1-declutter-2611'), false)
    for (const banned of ['地圖一開即見', '單元微關', '地圖底距', '稍後開放', '揀地圖', '打開地圖', '真題', '奪星', 'Flame']) {
      assert.equal(surface.includes(banned), false, banned)
    }
  })

  it('keeps a denser five-band path, map-first entry, and motion off', () => {
    const art = read('src/components/game/QuestPathArt.tsx')
    const quest = read('src/components/game/MapQuest.tsx')
    const chrome = read('src/components/game/MapQuestChrome.tsx')
    const css = read('src/index.css')
    assert.match(art, /data-quest-slot="empty"/)
    assert.match(art, /data-quest-density="slots"/)
    assert.equal(art.includes('data-quest-band='), false)
    assert.equal(art.includes('應試練習場'), false)
    assert.equal(art.includes('otter-map-idle'), false)
    assert.equal(art.includes('world-map-biome-path-concept'), false)
    assert.equal(quest.includes('useState<string | null>(null)'), true)
    assert.match(quest, /data-quest-entry="path"/)
    assert.match(quest, /data-quest-state=\{framed \? 'checkpoint' : progress\}/)
    assert.match(quest, /questCurrentIndex\(0/)
    assert.match(chrome, /map\.motion\.off/)
    assert.match(chrome, /map\.motion\.on/)
    assert.equal(chrome.includes('SoftMotion'), false)
    assert.match(quest, /data-quest-mark=\{bob \? 'bob' : 'static'\}/)
    assert.match(quest, /data-quest-sticky="controls"/)
    assert.match(quest, /data-quest-under/)
    assert.match(quest, /data-quest-lesson-host/)
    assert.match(quest, /motion && current \? <QuestNodeRings/)
    assert.equal(quest.includes('motion ? <QuestNodeRings'), false)
    assert.match(quest, /current \? <QuestCurrentMark moves=\{moves\} bob=\{motion\}/)
    assert.equal(quest.includes('current && !motion'), false)
    assert.match(quest, /quest-ring-pulse/)
    assert.match(quest, /data-quest-rings="on"/)
    assert.match(quest, /data-soft-motion=\{motion \? 'on' : 'off'\}/)
    assert.match(quest, /data-quest-lip=\{locked \? 'locked' : 'solid'\}/)
    assert.match(quest, /quest-puck-press/)
    assert.match(css, /\.quest-puck\[data-quest-lip='solid'\]/)
    assert.match(css, /\.quest-current-mark\[data-quest-mark='static'\]/)
    assert.match(css, /\.quest-current-mark\[data-quest-mark='bob'\]/)
    assert.match(css, /prefers-reduced-motion: reduce/)
    assert.match(css, /\.quest-map-sticky/)
    assert.match(css, /\.quest-map-under/)
    assert.match(css, /\.quest-map-sticky\s*\{[^}]*position:\s*relative/s)
    assert.match(css, /\.quest-map-sticky\s*\{[^}]*z-index:\s*0/s)
    assert.doesNotMatch(css, /\.quest-map-sticky\s*\{[^}]*position:\s*sticky/s)
    assert.match(css, /\.quest-map-under\s*\{[^}]*contain:\s*paint/s)
    assert.match(css, /\.quest-map-under\s*\{[^}]*overflow:\s*clip/s)
    assert.match(css, /\.quest-map-under\s*\{[^}]*z-index:\s*0/s)
    assert.doesNotMatch(css, /\.quest-map-under\s*\{[^}]*overflow-y:\s*auto/s)
    assert.equal(css.includes('height: 100svh'), false)
    assert.equal(css.includes('html:has([data-quest-map]) body'), false)
    assert.equal(css.includes('grid-template-rows: auto minmax(0, 1fr)'), false)
    assert.equal(quest.includes('overflow-y-auto'), false)
    assert.equal(quest.includes('grid-rows-[auto_minmax(0,1fr)]'), false)
    assert.match(css, /html:has\(\[data-quest-map\]\) \.platform-header/)
    assert.match(css, /#root:has\(\[data-quest-map\]\) main \{[^}]*padding-top:\s*0/)
    assert.equal(/#root:has\(\[data-quest-map\]\) nav\.map-one-chrome\s*\{[^}]*position:\s*static/.test(css), false)
    assert.equal(quest.includes('wrap-anywhere'), false)
    assert.match(css, /prefers-reduced-motion: reduce/)
    assert.match(css, /\.quest-ring-pulse/)
    const layout = questPathLayout(5)
    assert.equal(layout.points.length, 5)
    const overlaps = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }, margin = 8) =>
      !(a.x + a.w + margin <= b.x || b.x + b.w + margin <= a.x || a.y + a.h + margin <= b.y || b.y + b.h + margin <= a.y)
    for (const count of [6, 7]) {
      const dense = questPathLayout(count)
      assert.equal(dense.points.length, count)
      for (let i = 0; i < count; i++) {
        const label = questLabelBox(dense.points[i])
        for (let j = 0; j < count; j++) {
          if (questBand(j) === 'garden') continue
          assert.equal(overlaps(label, questSceneBox(j, dense.points[j])), false, `label ${i} scene ${j} count ${count}`)
        }
      }
    }
    const questSource = read('src/components/game/MapQuest.tsx')
    assert.match(questSource, /questLabelSpan/)
    assert.match(questSource, /className="relative mt-2 w-full"/)
    assert.equal(questSource.includes('max-w-[24rem]'), false)
    const phone = questPathLayout(7)
    assert.equal(phone.width, 360)
    assert.equal(phone.points[0].x, 112)
    assert.equal(phone.points[1].x, 248)
    const frame = questPathLayout(7, 236, 124, 960)
    assert.equal(frame.width, 960)
    assert.ok(frame.points[0].x < 180)
    assert.ok(frame.points[1].x > 780)
    assert.ok(frame.points[1].x - frame.points[0].x > frame.width * 0.7)
    assert.ok(Math.abs(questLabelSpan(360) - 0.56) < 0.001)
    assert.ok(questLabelSpan(960) < 0.25)
    for (let i = 0; i < frame.points.length; i++) {
      const label = questLabelBox(frame.points[i], frame.width)
      assert.ok(label.x >= 0)
      assert.ok(label.x + label.w <= frame.width + 0.5)
      for (let j = 0; j < frame.points.length; j++) {
        if (questBand(j) === 'garden') continue
        const scene = questSceneBox(j, frame.points[j], frame.width)
        assert.equal(overlaps(label, scene), false, `wide label ${i} scene ${j}`)
        assert.ok(scene.x >= 0)
        assert.ok(scene.x + scene.w <= frame.width + 0.5)
      }
    }
    assert.match(questSource, /QuestPathArt/)
    assert.equal(questSource.includes('unit.coverImage'), false)
    assert.match(questSource, /coverForStudent\(unit\)\.coverImage/)
    assert.match(questSource, /data-unit-image=\{showCover \? 'cover' : 'empty'\}/)
    assert.match(questSource, /<PathNode\n\s+key=\{unit\.id\}/)
    assert.match(questSource, /const unitSrcKey = `\$\{unitId\}:\$\{src\}`/)
    assert.match(questSource, /brokenUnitSrc !== unitSrcKey/)
    assert.match(questSource, /key=\{unitSrcKey\}/)
    assert.match(questSource, /e\.currentTarget\.naturalWidth === 0/)
    assert.match(questSource, /setBrokenUnitSrc\(unitSrcKey\)/)
    assert.equal(questSource.includes('grid-cols-2'), false)
    assert.equal(questSource.includes('TrailCard'), false)
    const year = read('src/components/game/F4YearList.tsx')
    assert.match(year, /unit\.coverImage/)
    assert.match(year, /UnitImageCard/)
    assert.equal(year.includes('grid-cols-2'), false)
    assert.equal(year.includes('grid-cols-4'), false)
    assert.deepEqual(
      [0, 1, 2, 3, 4].map(questBand),
      ['garden', 'studio', 'classroom', 'frames', 'exam'],
    )
    assert.equal(questNodeFramed(3), true)
    assert.equal(questNodeFramed(0), false)
    assert.equal(questCurrentIndex(0, 5), 0)
    assert.equal(questNodeProgress(0, 0), 'current')
    assert.equal(questNodeProgress(1, 1), 'current')
    assert.equal(questNodeProgress(0, 1), 'done')
    assert.equal(questNodeProgress(2, 1), 'locked')
    assert.equal(questMotionPrefFromStored(null), false)
    assert.equal(questMotionPrefFromStored('0'), false)
    assert.equal(questMotionPrefFromStored('1'), true)
    assert.equal(questMotionPlay({ pref: false, reduceMotion: false, prefersReducedMotion: false }), false)
    assert.equal(questMotionPlay({ pref: true, reduceMotion: false, prefersReducedMotion: false }), true)
    assert.equal(questMotionPlay({ pref: true, reduceMotion: true, prefersReducedMotion: false }), false)
    assert.equal(questMotionPlay({ pref: true, reduceMotion: false, prefersReducedMotion: true }), false)
    const wide = questPathSpacing(384, false)
    const narrow = questPathSpacing(228, false)
    const narrowBi = questPathSpacing(228, true)
    const phoneBi = questPathSpacing(308, true)
    assert.equal(wide.gap, 236)
    assert.equal(wide.bottom, 124)
    assert.ok(narrow.gap >= wide.gap)
    assert.ok(narrowBi.gap >= narrow.gap)
    assert.ok(narrowBi.bottom >= wide.bottom)
    assert.ok(phoneBi.gap <= 190)
    assert.ok(phoneBi.gap >= 170)
    const spaced = questPathLayout(7, narrowBi.gap, narrowBi.bottom)
    assert.equal(spaced.points.length, 7)
    assert.ok(spaced.points[1].y - spaced.points[0].y >= narrowBi.gap)
    const files = {
      'zh-Hant': ['動態：關', '動態：開'],
      'zh-Hans': ['动态：关', '动态：开'],
      en: ['Motion: Off', 'Motion: On'],
    } as const
    for (const [locale, [off, on]] of Object.entries(files)) {
      const bag = JSON.parse(read(`src/i18n/${locale}.json`)) as Record<string, string>
      assert.equal(bag['map.motion.off'], off, locale)
      assert.equal(bag['map.motion.on'], on, locale)
      assert.equal(bag['map.motion.off'].includes('Soft'), false)
      assert.equal(bag['map.grade.f4'] === 'S.4', false)
    }
    const hant = JSON.parse(read('src/i18n/zh-Hant.json')) as Record<string, string>
    assert.equal(hant['map.band.garden'], '觀察園')
    assert.equal(hant['map.band.studio'], '畫室')
    assert.equal(hant['map.band.classroom'], '課室')
    assert.equal(hant['map.band.frames'], '像框牆')
    assert.equal(hant['map.band.exam'], '應試練習場')
    assert.equal(hant['map.track.history'], '藝術史')
    assert.equal(hant['map.track.media'], '媒介入門')
  })
})
