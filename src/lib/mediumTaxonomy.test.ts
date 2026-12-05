import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { SOUND_MOTION_DEFAULT } from '../game/softMotion.ts'
import {
  emptyOutline,
  loadSbaSeriesOutline,
  saveSbaSeriesOutline,
  withRwbPrompt,
} from './sbaSeriesOutline.ts'
import { appendArtistOutlineLine, appendStoredArtistOutline } from './sbaOutlineLink.ts'
import {
  familyMatches,
  matchesQuery,
  mediumFamilies,
  regionBucket,
  studentRegionKey,
  type MediumFamily,
} from './mediumTaxonomy.ts'
import type { Artist } from '../types.ts'

const FORBIDDEN = /[\u7684\u628A\u5572\u4F86\u6765\u771E\u54EA\u754C\u5487\u5609\u5649\u95D8\u5728\u5427\u55F0\u55EC\u564F\u95DE\u5629]/

function read(path: string) {
  return readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../', path), 'utf8')
}

function artist(partial: Partial<Artist> & Pick<Artist, 'id' | 'name_zh' | 'medium'>): Artist {
  return {
    name_en: '',
    region: 'east',
    era: null,
    themes: [],
    style_keywords: [],
    bio_short: null,
    image_url: null,
    ...partial,
  }
}

describe('art library medium families', () => {
  const picasso = artist({
    id: 'WEST-PICASSO-01',
    name_zh: '巴勃羅·畢加索',
    name_en: 'Pablo Picasso',
    medium: '油畫／雕塑／拼貼',
    culture_group: 'Western',
    region: 'west',
  })
  const chu = artist({
    id: 'CN-CHUTC-01',
    name_zh: '朱德群',
    name_en: 'Chu Teh-Chun',
    medium: '油畫（抽象）',
    culture_group: 'Chinese_Contemporary',
  })
  const bada = artist({
    id: 'CN-BADASHANREN-01',
    name_zh: '八大山人／朱耷',
    name_en: 'Bada Shanren / Zhu Da',
    medium: '水墨',
    culture_group: 'CN_MingQing',
    themes: ['符號花鳥'],
  })
  const lui = artist({
    id: 'CN-LV-01',
    name_zh: '呂壽琨',
    name_en: 'Lui Shou-kwan',
    medium: '水墨',
    culture_group: 'HK_Local',
    dse_concept: '新水墨將山水提煉為精神抽象',
    style_keywords: ['焦墨塊面', '留白'],
  })
  const qi = artist({
    id: 'CN-QIBS-01',
    name_zh: '齊白石',
    name_en: 'Qi Baishi',
    medium: '水墨設色',
    culture_group: 'Chinese_Contemporary',
    style_keywords: ['大寫意'],
  })
  const gao = artist({
    id: 'CN-GAOJF-01',
    name_zh: '高劍父',
    name_en: 'Gao Jianfu',
    medium: '水墨設色',
    culture_group: 'CN_HK',
  })
  const chen = artist({
    id: 'CN-CHENSR-01',
    name_zh: '陳樹人',
    name_en: 'Chen Shuren',
    medium: '水墨設色',
    culture_group: 'CN_HK',
  })

  it('keeps composite medium strings and still includes them in a family', () => {
    assert.equal(picasso.medium, '油畫／雕塑／拼貼')
    assert.equal(qi.medium, '水墨設色')
    const painting: MediumFamily = 'painting'
    const ink: MediumFamily = 'ink'
    assert.equal(familyMatches(picasso, painting), true)
    assert.equal(familyMatches(chu, painting), true)
    for (const person of [bada, lui, qi, gao, chen]) assert.equal(familyMatches(person, ink), true)
    assert.ok(mediumFamilies(picasso).includes('painting'))
    assert.ok(mediumFamilies(picasso).length <= 3)
    assert.equal(mediumFamilies(picasso).includes('ink'), false)
  })

  it('maps region codes to student buckets and hides the raw code', () => {
    assert.equal(regionBucket(artist({ id: 'hk', name_zh: '本地', medium: '水墨', culture_group: 'HK_Local' })), 'hk')
    assert.equal(regionBucket(gao), 'hk')
    assert.equal(regionBucket(bada), 'ancient')
    assert.equal(
      regionBucket(
        artist({
          id: 'song',
          name_zh: '宋代畫家',
          medium: '水墨',
          culture_group: 'Chinese_Contemporary',
          spld_summary: '宋代畫家。山水好靜。',
        }),
      ),
      'ancient',
    )
    assert.equal(
      regionBucket(artist({ id: 'yuan', name_zh: '元人', medium: '水墨', culture_group: 'CN_Yuan' })),
      'ancient',
    )
    assert.equal(regionBucket(qi), 'china')
    assert.equal(regionBucket(chu), 'china')
    assert.equal(regionBucket(picasso), 'west')
    assert.equal(
      regionBucket(artist({ id: 'intl', name_zh: '國際', medium: '裝置', culture_group: 'International', region: 'west' })),
      'west',
    )
    assert.equal(studentRegionKey(bada), 'ac.filter.region.ancient')
    assert.equal(studentRegionKey(qi), 'ac.filter.region.china')
    assert.equal(studentRegionKey(gao), 'ac.filter.region.hk')
    assert.equal(studentRegionKey(picasso), 'ac.filter.region.west')
    assert.equal(String(studentRegionKey(bada)).includes('CN_MingQing'), false)
  })
})

describe('art library search aliases', () => {
  const goghTraditional = artist({
    id: 'WEST-VANGOGH-01',
    name_zh: '文森特·梵高',
    name_en: 'Vincent van Gogh',
    medium: '油畫',
    region: 'west',
  })
  const goghValley = artist({
    id: 'gogh-valley',
    name_zh: '梵谷',
    name_en: 'Vincent van Gogh',
    medium: 'oil',
    region: 'west',
  })
  const monetTraditional = artist({
    id: 'WEST-MONET-01',
    name_zh: '克勞德·莫奈',
    name_en: 'Claude Monet',
    medium: '油畫',
    region: 'west',
  })
  const monetValley = artist({
    id: 'monet-valley',
    name_zh: '莫內',
    name_en: 'Claude Monet',
    medium: 'oil',
    region: 'west',
  })
  const kahloFlower = artist({
    id: 'WEST-KAHLO-01',
    name_zh: '弗里達·卡蘿',
    name_en: 'Frida Kahlo',
    medium: '油畫',
    region: 'west',
  })
  const kahloShort = artist({
    id: 'kahlo-short',
    name_zh: '卡洛',
    name_en: 'Frida Kahlo',
    medium: 'oil',
    region: 'west',
  })

  it('resolves the three alias pairs both ways and keeps English names', () => {
    assert.equal(matchesQuery(goghTraditional, '梵谷'), true)
    assert.equal(matchesQuery(goghValley, '梵高'), true)
    assert.equal(matchesQuery(monetTraditional, '莫內'), true)
    assert.equal(matchesQuery(monetValley, '莫奈'), true)
    assert.equal(matchesQuery(kahloFlower, '卡洛'), true)
    assert.equal(matchesQuery(kahloShort, '卡蘿'), true)
    assert.equal(matchesQuery(goghTraditional, 'Picasso'), false)
    assert.equal(matchesQuery(goghTraditional, 'van Gogh'), true)
    assert.equal(matchesQuery(monetTraditional, 'Monet'), true)
    assert.equal(matchesQuery(kahloFlower, 'Kahlo'), true)
    assert.equal(matchesQuery(artist({ id: 'p', name_zh: '巴勃羅·畢加索', name_en: 'Pablo Picasso', medium: '油畫' }), 'Picasso'), true)
    assert.equal(matchesQuery(goghTraditional, '水墨'), false)
    assert.equal(matchesQuery(artist({ id: 'ink', name_zh: '齊白石', medium: '水墨設色', themes: ['都市'] }), '都市'), true)
  })
})

describe('series outline append', () => {
  it('appends one line and keeps the guest draft', () => {
    let state = withRwbPrompt(emptyOutline(), 'theme', 4, '學生已寫低呢句')
    state = withRwbPrompt(state, 'research', 0, '原有研究')
    const next = appendArtistOutlineLine(
      state,
      'themeArtists',
      '齊白石（水墨設色）。學習參考，唔抄畫風。',
      { id: 'CN-QIBS-01', name: '齊白石', query: '水墨設色' },
    )
    assert.equal(next.rwb['theme:4'], '學生已寫低呢句\n齊白石（水墨設色）。學習參考，唔抄畫風。')
    assert.equal(next.rwb['research:0'], '原有研究')
    assert.equal(next.artistRefs[0]?.id, 'CN-QIBS-01')
    assert.equal(next.portfolio.themeTitle, '')
    const storage = {
      value: '',
      getItem: () => (storage.value ? storage.value : null),
      setItem: (_key: string, value: string) => {
        storage.value = value
      },
    }
    saveSbaSeriesOutline(next, storage)
    const loaded = loadSbaSeriesOutline(storage)
    assert.equal(loaded.rwb['theme:4'], next.rwb['theme:4'])
    assert.equal(loaded.artistRefs[0]?.name, '齊白石')
    const again = appendStoredArtistOutline(
      'makingLink',
      '再加一句。',
      { id: 'CN-LV-01', name: '呂壽琨', query: '水墨' },
      storage,
    )
    assert.equal(again.rwb['theme:4'], next.rwb['theme:4'])
    assert.equal(again.rwb['making:2'], '再加一句。')
    assert.equal(again.artistRefs.length, 2)
  })

})

describe('issued library copy', () => {
  const hant = JSON.parse(read('src/i18n/zh-Hant.json')) as Record<string, string>

  it('matches the issued locale table and keeps live labels', () => {
    const issued: Record<string, string> = {
      'ac.filter.family.ink': '水墨／書畫',
      'ac.filter.family.painting': '西畫／繪畫',
      'ac.filter.family.print': '版畫／素描／平面',
      'ac.filter.family.sculpture': '雕塑／立體',
      'ac.filter.family.installation': '裝置／空間／建築',
      'ac.filter.family.photo': '攝影／錄像／數碼',
      'ac.filter.family.conceptual': '觀念／行為／混合媒介',
      'ac.filter.region.ancient': '中國古代藝術家',
      'ac.search.ph': '輸入中／英姓名、媒介或主題（例：水墨、都市、Picasso）…',
      'ac.filter.sub.ink.all': '全部水墨',
      'ac.filter.sub.ink.color': '水墨設色',
      'ac.filter.sub.ink.brush': '工筆／寫意',
      'ac.filter.sub.ink.modern': '現代／新水墨',
      'ac.filter.sub.ink.subject': '山水／花鳥',
      'ac.filter.sub.ink.script': '書法／跨媒介',
      'ac.filter.summary': '已篩選：{n} / {total} 位藝術家',
      'ac.filter.reset': '重設篩選',
      'ac.filter.foldExpand': '展開篩選（地區／媒介）▼',
      'ac.filter.foldCollapse': '摺疊篩選 ▲',
      'ac.list.more': '顯示更多藝術家（尚有 {n} 位）',
      'ac.sbaPoints.heading': 'SBA 大綱參考要點（借構圖、概念、物料思維，唔抄畫風）',
      'ac.sbaPoint.form': '可借鑑形式／構圖',
      'ac.sbaPoint.concept': '可借鑑概念／主題',
      'ac.sbaPoint.medium': '媒介與物料連結',
      'ac.sbaPoint.workbook': '研究工作簿反思提示（學到／唔跟／想自己試）',
      'ac.outline.add': '加入系列大綱',
      'ac.outline.added': '已加入系列大綱草稿（暫存本機）',
      'ac.outline.open': '打開系列大綱查看',
      'ac.outline.goLibrary': '去藝術圖書館搵參考藝術家',
      'ac.outline.savedArtists': '已存參考藝術家',
      'ac.outline.savedArtistsExpandRest': '展開其餘 {n} 位參考藝術家 ▼',
      'ac.outline.savedArtistsCollapse': '摺疊參考藝術家 ▲',
      'ac.outline.findSimilar': '喺藝術圖書館搵相近媒介／主題藝術家',
      'ac.media.sourceLink': '出處連結',
      'artwork.attribution.ascribed': '相傳係呢位畫家嘅作品',
    }
    for (const [key, value] of Object.entries(issued)) {
      assert.equal(hant[key], value, key)
      assert.equal(FORBIDDEN.test(value), false, key)
    }
    assert.equal(hant['ac.search'], '搜尋藝術家')
    assert.equal(hant['ac.filter.medium.all'], '全部媒介')
    assert.equal(hant['ac.media.empty'], '暫無合法圖')
    assert.equal(hant['ac.sba'], 'SBA 轉化建議')
    assert.equal(hant['ac.list.hide'], '收起藝術家')
    assert.equal(hant['ac.list.show'], '顯示藝術家（{n}）')
    assert.equal(hant['ac.filter.region.mingqing'], '明清')
    assert.equal(hant['tab.library'], '藝術圖書館')
    assert.equal(SOUND_MOTION_DEFAULT, false)
  })

  it('wires families, phone pills, outline append, and the institution link', () => {
    const compare = read('src/components/ArtistCompare.tsx')
    const chrome = read('src/components/LibraryFilterChrome.tsx')
    const detail = read('src/components/ArtistDetail.tsx')
    const outline = read('src/components/SbaSeriesOutline.tsx')
    const look = read('src/components/CropAskEntry.tsx')
    const pills = read('src/components/SavedArtistPills.tsx')
    const motion = read('src/game/softMotion.ts')
    assert.equal(compare.includes('mediaOptions'), false)
    assert.equal(compare.includes('mingqing'), false)
    assert.match(compare, /max-width: 639px/)
    assert.match(compare, /library-show-more/)
    assert.match(compare, /filtered\.slice\(0, shown\)/)
    assert.equal(/phone && filtered/.test(compare), false)
    assert.equal(compare.includes('showPills={listOpen || phone}'), false)
    assert.equal(chrome.includes('overflow-x-auto'), false)
    assert.equal(chrome.includes('flex-nowrap'), false)
    assert.match(chrome, /ac\.filter\.foldExpand/)
    assert.match(chrome, /ac\.filter\.foldCollapse/)
    assert.match(chrome, /library-filter-region/)
    assert.match(chrome, /library-filter-medium/)
    assert.match(chrome, /library-ink-subs/)
    assert.match(compare, /studentRegionKey/)
    assert.match(detail, /ac\.media\.sourceLink/)
    assert.match(detail, /ArtistSbaPoints/)
    assert.match(detail, /studentRegionKey/)
    assert.match(read('src/lib/compareInsights.ts'), /buildArtistSbaPoints/)
    assert.match(outline, /ac\.outline\.goLibrary/)
    assert.match(outline, /SavedArtistPills/)
    assert.match(look, /ac\.outline\.savedArtists/)
    assert.match(look, /ac\.outline\.findSimilar/)
    assert.match(look, /ac\.outline\.goLibrary/)
    assert.match(look, /SavedArtistPills/)
    assert.equal(pills.includes('overflow-x-auto'), false)
    assert.equal(outline.includes('overflow-x-auto'), false)
    assert.equal(look.includes('overflow-x-auto'), false)
    for (const key of [
      'ac.filter.foldExpand',
      'ac.filter.foldCollapse',
      'ac.outline.savedArtistsExpandRest',
      'ac.outline.savedArtistsCollapse',
    ]) {
      assert.equal(hant[key].includes('\u647b'), false, key)
      assert.equal(hant[key].includes('\u6415'), false, key)
      assert.equal(hant[key].includes('\u63f0'), false, key)
    }
    assert.equal(hant['ac.filter.foldCollapse'].includes('\u647a'), true)
    assert.equal(hant['ac.outline.savedArtistsCollapse'].includes('\u647a'), true)
    assert.match(motion, /SOUND_MOTION_DEFAULT = false/)
    assert.equal(compare.includes('\u4f86\u6e90\u9023\u7d50'), false)
    assert.equal(detail.includes('\u4f86\u6e90\u9023\u7d50'), false)
  })
})
