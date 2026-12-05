import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import seed from '../data/track-a-expansion.json' with { type: 'json' }
import { SOUND_MOTION_DEFAULT } from '../game/softMotion.ts'
import type { Artist } from '../types.ts'
import { parseArtistMedia } from './artistMedia.ts'
import { LIBRARY_FIRST_PAINT, matchesQuery, mediumFamilies } from './mediumTaxonomy.ts'
import {
  applyLibraryExpansion,
  expansionArtist,
  libraryExpansionEnabled,
  mergeExpansionMedia,
  type ExpansionFile,
} from './libraryExpansion.ts'

const file = seed as ExpansionFile
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

function read(path: string) {
  return readFileSync(resolve(root, path), 'utf8')
}

const FORBIDDEN = /[\u7684\u628A\u5572\u4F86\u6765\u5487\u5609\u5649\u95D8\u5728\u5427\u55F0\u55EC\u564F\u95DE\u5629\u771E]/

function liveArtist(index: number): Artist {
  return {
    id: `LIVE-${index}`,
    name_en: `Live Person ${index}`,
    name_zh: `現網畫家${index}`,
    region: 'east',
    era: null,
    medium: '水墨',
    themes: [],
    style_keywords: [],
    bio_short: null,
    image_url: null,
    culture_group: 'CN_MingQing',
  }
}

describe('track A preview expansion', () => {
  it('loads the checked seed on production, preview, and local', () => {
    assert.equal(libraryExpansionEnabled('production'), true)
    assert.equal(libraryExpansionEnabled('preview'), true)
    assert.equal(libraryExpansionEnabled(''), true)
    assert.equal(libraryExpansionEnabled('disabled'), false)
    assert.equal(libraryExpansionEnabled('off'), false)
    assert.equal(SOUND_MOTION_DEFAULT, false)
    assert.match(read('src/game/softMotion.ts'), /SOUND_MOTION_DEFAULT = false/)
    assert.match(read('src/components/ArtistCompare.tsx'), /libraryExpansionEnabled|loadExpansionSeed/)
    assert.match(read('src/components/ArtistCompare.tsx'), /count: LIBRARY_FIRST_PAINT/)
    assert.equal(LIBRARY_FIRST_PAINT, 24)
    assert.equal(read('src/i18n/zh-Hant.json').includes('顯示更多藝術家（尚有 {n} 位）'), true)
  })

  it('merges Bruegel once and finds both Chinese names', () => {
    const rows = file.artists.filter((row) => row.name_zh_en.includes('Bruegel the Elder'))
    assert.equal(rows.length, 1)
    assert.match(rows[0].name_zh_en, /^布魯格爾 /)
    const artist = expansionArtist(rows[0], 'zh-Hant')
    assert.equal(artist.name_zh, '布魯格爾')
    assert.equal(matchesQuery(artist, '布魯格爾'), true)
    assert.equal(matchesQuery(artist, '勃魯蓋爾'), true)
    assert.equal(matchesQuery(artist, 'Pieter Bruegel'), true)
  })

  it('maps every new origin and the twelve live backfills onto a live family', () => {
    for (const row of file.artists) {
      const artist = expansionArtist(row, 'zh-Hant')
      assert.ok(mediumFamilies(artist).length > 0, row.artist_id)
      assert.equal(FORBIDDEN.test(row.origin), false, row.origin)
      assert.equal(row.origin.includes('界面'), false)
    }
    for (const row of file.origin_backfill) {
      const artist: Artist = { ...liveArtist(1), id: row.artist_id, medium: null }
      const patched = applyLibraryExpansion([artist], { ...file, artists: [] }, 'zh-Hant')
      assert.equal(patched[0]?.medium, row.origin)
      assert.ok(mediumFamilies(patched[0]).length > 0, row.artist_id)
    }
    assert.equal(file.origin_backfill.length, 12)
  })

  it('counts Track A beyond a 126-row live list and resets the published remainder', () => {
    const live = Array.from({ length: 126 }, (_, index) => liveArtist(index))
    const merged = applyLibraryExpansion(live, file, 'zh-Hant')
    assert.equal(file.track_a_count, 500)
    assert.equal(file.wave1_count, 126)
    assert.equal(file.wave2_count, 374)
    assert.equal(file.track_a_count, file.wave1_count + file.wave2_count)
    assert.equal(file.honest_gap, Math.max(0, 500 - file.track_a_count))
    assert.equal(file.verified_105_wave, 'verified-105-additional-dec5-2612')
    assert.equal(file.verified_105_count, 105)
    assert.equal(file.artists.filter((row) => row.track === 'wave1' || row.track === 'wave2').length, 500)
    assert.equal(file.artists.filter((row) => row.track === file.verified_105_wave).length, 105)
    assert.equal(merged.length, 731)
    const firstPaint = LIBRARY_FIRST_PAINT
    assert.equal(firstPaint, 24)
    assert.equal(merged.length - firstPaint, 707)
    const afterOneMoreClick = firstPaint + LIBRARY_FIRST_PAINT
    assert.equal(merged.length - afterOneMoreClick, 683)
    assert.match(read('src/components/ArtistCompare.tsx'), /current\.count \+ LIBRARY_FIRST_PAINT/)
    const blob = JSON.stringify(file)
    for (const marker of [
      'clevelandart.org/art/1997.95',
      'clevelandart.org/art/1966.11',
      'clevelandart.org/art/1961.38',
      'clevelandart.org/art/2013.51',
      'clevelandart.org/art/1924.989',
      'clevelandart.org/art/1961.261',
      'clevelandart.org/art/1944.90',
      'clevelandart.org/art/1970.160',
      'clevelandart.org/art/1959.190',
    ]) {
      assert.equal(blob.includes(marker), false, marker)
    }
    assert.equal(file.media.every((row) => row.credit == null && row.status === 'ok' && row.image_url?.startsWith('https://')), true)
  })

  it('aligns the issued Giotto display and drops the four unclean aliases', () => {
    const blob = JSON.stringify(file)
    assert.equal(blob.includes('弗蘭西斯卡的彼埃羅'), false)
    assert.equal(blob.includes('杜來'), false)
    assert.equal(blob.includes('艾德嘉·竇加'), false)
    assert.equal(blob.includes('艾德嘉·德加'), false)
    const giotto = file.artists.find((row) => row.artist_id === 'WEST-GIOTTO-01')
    assert.ok(giotto)
    assert.match(giotto.name_zh_en, /^喬托 /)
    assert.equal(giotto.name_zh_hans, '乔托')
    assert.ok(giotto.search_aliases?.includes('喬託'))
    assert.ok(giotto.search_aliases?.includes('喬託·迪·邦多內'))
    const artist = expansionArtist(giotto, 'zh-Hant')
    assert.equal(artist.name_zh, '喬托')
    assert.equal(matchesQuery(artist, '喬托'), true)
    assert.equal(matchesQuery(artist, '喬託'), true)
    const francesca = file.artists.find((row) => row.artist_id === 'WEST-FRANCESCA-01')
    const durer = file.artists.find((row) => row.artist_id === 'WEST-ARTIST-01')
    const degas = file.artists.find((row) => row.artist_id === 'WEST-DEGAS-01')
    assert.equal(francesca?.name_zh_en.startsWith('弗蘭切斯卡'), true)
    assert.equal(durer?.name_zh_en, '杜勒 (Albrecht Dürer)')
    assert.ok(durer?.search_aliases?.includes('阿爾布雷希特·丟勒'))
    assert.ok(durer?.search_aliases?.includes('丟勒'))
    assert.equal(degas?.name_zh_en, '竇加 (Edgar Degas)')
    assert.ok(degas?.search_aliases?.includes('埃德加·德加'))
    assert.ok(degas?.search_aliases?.includes('德加'))
    assert.ok(degas?.search_aliases?.includes('愛德加·竇加'))
    assert.equal(blob.includes('程嘉燧'), true)
    assert.equal(blob.includes('用嘉'), true)
    assert.equal(blob.includes('清在居士'), true)
    assert.equal(blob.includes('自在居士'), true)
    assert.equal(blob.includes('水墨設色／風俗／界畫'), true)
    const cheng = file.artists.find((row) => row.artist_id === 'CN-CHENGJIASUI-01')
    const chengArt = file.media.find((row) => row.id === 'ex-CN-CHENGJIASUI-01-art')
    assert.ok(cheng)
    assert.equal(cheng.name_zh_en, '程嘉燧 (Cheng Jiasui)')
    assert.equal(matchesQuery(expansionArtist(cheng, 'zh-Hant'), '程嘉燧'), true)
    assert.equal(cheng.wikidata_qid, 'Q1022213')
    assert.deepEqual(cheng?.search_aliases, ['偈庵', '松圓', '孟陽', '松圓詩老'])
    assert.equal(chengArt?.status, 'ok')
    assert.equal(chengArt?.license, 'Public domain')
    assert.equal(chengArt?.title_en, 'Scholar Playing a Qin 弹琴折扇')
    assert.equal(
      chengArt?.image_url,
      'https://upload.wikimedia.org/wikipedia/commons/9/99/Cheng_Jiasui_-_Scholar_Playing_a_Qin_%28Zither%29_-_1941.1031_-_Art_Institute_of_Chicago.jpg',
    )
    assert.equal(chengArt?.image_url?.includes('artic.edu'), false)
  })

  it('does not attach expansion media onto an occupied live artist id', () => {
    const merged = mergeExpansionMedia(
      [
        {
          id: 'live-row',
          artist_id: file.media[0].artist_id,
          kind: 'artwork',
          status: 'ok',
          image_url: 'https://example.com/live.jpg',
          source_url: null,
          license: 'Public domain',
          credit: null,
          title_en: null,
          title_zh_hant: null,
          title_zh_hans: null,
          year: null,
          sort_order: 0,
        },
      ],
      file,
    )
    assert.equal(merged.filter((row) => row.artist_id === file.media[0].artist_id).length, 1)
    assert.ok(merged.length > 1)
  })

  it('keeps both display-name spellings searchable for the seven lints', () => {
    const pairs: [string, string][] = [
      ['羅倫佐·洛托', '羅倫佐·洛託'],
      ['龐培奧·巴托尼', '龐培奧·巴託尼'],
      ['托馬斯·莫蘭', '託馬斯·莫蘭'],
      ['揚·范霍延', '揚·範霍延'],
      ['俵屋宗達', '俵屋宗逹'],
      ['葛飾應為', '葛飾應爲'],
      ['酒井抱一', '抱一'],
    ]
    for (const [display, harvest] of pairs) {
      const row = file.artists.find((item) => item.name_zh_en.startsWith(`${display} `))
      assert.ok(row, display)
      assert.equal(row.track, 'verified-105-additional-dec5-2612')
      const artist = expansionArtist(row, 'zh-Hant')
      assert.equal(artist.name_zh, display)
      assert.equal(matchesQuery(artist, display), true)
      assert.equal(matchesQuery(artist, harvest), true)
      assert.ok(row.search_aliases?.includes(harvest))
    }
    for (const qid of ['Q9319', 'Q706519', 'Q312096', 'Q334001']) {
      const row = file.artists.find((item) => item.wikidata_qid === qid)
      assert.ok(row)
      assert.equal(row.name_zh_en.includes('託'), false)
    }
  })

  it('shows the six ascribed captions and keeps File and date QS codes off the student face', () => {
    const ascribed = [
      ['Q15897223', '陳居中'],
      ['Q312616', '彼得魯斯·克里斯特斯'],
      ['Q8457', '柯勒喬'],
      ['Q717097', '弗朗切斯科·格拉納奇'],
      ['Q866302', '比尚達斯'],
      ['Q156889', '蘇珊·瓦拉東'],
    ] as const
    const hant = JSON.parse(read('src/i18n/zh-Hant.json')) as Record<string, string>
    assert.equal(hant['artwork.attribution.ascribed'], '相傳係呢位畫家嘅作品')
    assert.equal(FORBIDDEN.test(hant['artwork.attribution.ascribed']), false)
    assert.match(read('src/components/ArtistDetail.tsx'), /artwork\.attribution\.ascribed/)
    assert.equal(read('src/components/ArtistDetail.tsx').includes('歸於'), false)
    const waveIds = new Set(
      file.artists.filter((row) => row.track === 'verified-105-additional-dec5-2612').map((row) => row.artist_id),
    )
    assert.equal(waveIds.size, 105)
    const waveMedia = file.media.filter((row) => waveIds.has(row.artist_id))
    assert.equal(waveMedia.length, 105)
    const flagged = waveMedia.filter((row) => row.attribution === 'ascribed')
    assert.equal(flagged.length, 6)
    for (const [qid, name] of ascribed) {
      const artist = file.artists.find((row) => row.wikidata_qid === qid)
      assert.ok(artist)
      assert.equal(artist.name_zh_en.startsWith(`${name} `), true)
      const artwork = file.media.find((row) => row.artist_id === artist.artist_id)
      assert.ok(artwork)
      assert.equal(artwork.attribution, 'ascribed')
      assert.equal(artwork.credit, null)
      const parsed = parseArtistMedia(artwork)
      assert.equal(parsed?.attribution, 'ascribed')
      assert.equal(artwork.title_en?.includes('File:'), false)
      assert.equal(artwork.title_en?.includes('date QS'), false)
    }
    for (const row of waveMedia) {
      assert.equal(row.title_en?.includes('File:'), false, row.id)
      assert.equal(row.title_en?.includes('date QS'), false, row.id)
      assert.equal(row.date_label?.includes('date QS') ?? false, false, row.id)
      assert.equal(row.date_label?.includes('QS:') ?? false, false, row.id)
      assert.equal(row.image_url?.includes('File:'), false, row.id)
      assert.equal(/\.(tiff?)($|\?)/i.test(row.image_url ?? ''), false, row.id)
    }
    const duccio = file.artists.find((row) => row.wikidata_qid === 'Q15792')
    assert.ok(duccio)
    assert.equal(duccio.name_zh_en.startsWith('杜喬 '), true)
    const duccioArt = file.media.find((row) => row.artist_id === duccio.artist_id)
    assert.equal(
      duccioArt?.image_url,
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/Duccio_-_torino.tiff/1280px-Duccio_-_torino.tiff.jpg',
    )
    assert.equal(duccioArt?.title_en, 'Gualino Madonna')
    assert.equal(duccioArt?.date_label, '1280–1283')
    assert.equal(parseArtistMedia(duccioArt)?.date_label, '1280–1283')
    const qsLabels = waveMedia.map((row) => row.date_label).filter(Boolean)
    assert.deepEqual(
      qsLabels.sort(),
      ['1280–1283', '1435–1438', '1508–1509', '1512–1516', '1520–1524', '1630s', 'circa 1476', 'circa 1555'].sort(),
    )
    const kent = file.artists.find((row) => row.wikidata_qid === 'Q114405')
    assert.equal(kent?.name_zh_en, '羅克韋爾·肯特 (Rockwell Kent)')
    assert.equal(file.media.find((row) => row.artist_id === kent?.artist_id)?.credit, null)
  })
})
