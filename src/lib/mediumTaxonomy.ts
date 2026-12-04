import type { Artist } from '../types'

/**
 * Inclusive medium families and student-facing region labels for the art library.
 * Cards keep the stored medium string. A work can sit in at most three families.
 */

export const LIBRARY_FIRST_PAINT = 24

export const MEDIUM_FAMILIES = [
  'ink',
  'painting',
  'print',
  'sculpture',
  'installation',
  'photo',
  'conceptual',
] as const

export type MediumFamily = (typeof MEDIUM_FAMILIES)[number]

export const INK_SUBS = ['all', 'color', 'brush', 'modern', 'subject', 'script'] as const

export type InkSub = (typeof INK_SUBS)[number]

export type CultureBucket = 'all' | 'hk' | 'china' | 'ancient' | 'west'

export type RegionInput = {
  culture_group?: string | null
  region?: 'east' | 'west' | null
  era?: string | null
  bio_short?: string | null
  spld_summary?: string | null
  dse_concept?: string | null
  themes?: string[] | null
  style_keywords?: string[] | null
}

const FAMILY_RULES: { id: MediumFamily; pattern: RegExp }[] = [
  { id: 'ink', pattern: /水墨|書畫|书画|書法|书法|彩墨|國畫|国画|工筆|工笔|寫意|写意|絹本|绢本|\bink\b|calligraphy/i },
  { id: 'painting', pattern: /油畫|油画|西畫|西画|繪畫|绘画|油彩|塑膠彩|塑胶彩|\boil\b|\bpainting\b|enamel|acrylic/i },
  { id: 'print', pattern: /版畫|版画|素描|平面|拼貼|拼贴|絲網|丝网|印刷|silkscreen|\bprint\b|collage|\bdrawing\b/i },
  { id: 'sculpture', pattern: /雕塑|木雕|立體|立体|銅像|铜像|sculpture|carving/i },
  { id: 'installation', pattern: /裝置|装置|建築|建筑|installation|architecture/i },
  { id: 'photo', pattern: /攝影|摄影|錄像|录像|數碼|数码|電影|电影|動畫|动画|\bphoto|video|digital|\bfilm\b/i },
  { id: 'conceptual', pattern: /觀念|观念|行為|行为|混合|聲音|声音|表演|conceptual|performance|\bmixed\b|\bsound\b/i },
]

const ALIAS_GROUPS: readonly (readonly string[])[] = [
  ['梵高', '梵谷'],
  ['莫奈', '莫內'],
  ['卡蘿', '卡洛'],
  ['布魯格爾', '勃魯蓋爾'],
]

const ANCIENT_TEXT =
  /(?:宋|元|明|清|唐|隋|漢|汉|秦|北宋|南宋|五代)(?:代|朝|末|初)?(?:畫家|画家|書畫家|书画家|藝術家|艺术家|僧人)|明四家|元四家|宋四家|元季四家|四僧|揚州八怪|扬州八怪|明末清初|吳門畫派|吴门画派|\b(?:Ming|Qing|Song|Yuan|Tang)\s+(?:painter|dynasty|master)/i

function foldAliases(text: string): string {
  let out = text
  for (const group of ALIAS_GROUPS) {
    const canon = group[0]
    for (const alias of group.slice(1)) {
      if (out.includes(alias)) out = out.split(alias).join(canon)
    }
  }
  return out
}

export function matchesQuery(artist: Artist, query: string): boolean {
  const q = query.trim()
  if (!q) return true
  const hay = foldAliases(
    [
      artist.name_en,
      artist.name_zh ?? '',
      artist.name_zh_hans ?? '',
      artist.medium ?? '',
      artist.culture_group ?? '',
      ...(artist.search_aliases ?? []),
      ...artist.themes,
      ...artist.style_keywords,
    ]
      .join(' ')
      .toLowerCase(),
  )
  const folded = foldAliases(q.toLowerCase())
  return folded
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => hay.includes(token))
}

export function mediumFamilies(artist: Pick<Artist, 'medium'>): MediumFamily[] {
  const medium = artist.medium ?? ''
  if (!medium.trim()) return []
  const found: MediumFamily[] = []
  for (const rule of FAMILY_RULES) {
    if (rule.pattern.test(medium) && !found.includes(rule.id)) found.push(rule.id)
    if (found.length >= 3) break
  }
  return found
}

function inkBlob(artist: Artist): string {
  return [artist.medium, artist.dse_concept, ...(artist.themes ?? []), ...(artist.style_keywords ?? [])]
    .filter(Boolean)
    .join(' ')
}

export function inkSubMatches(artist: Artist, sub: InkSub): boolean {
  if (sub === 'all') return true
  if (!mediumFamilies(artist).includes('ink')) return false
  const text = inkBlob(artist)
  const medium = artist.medium ?? ''
  switch (sub) {
    case 'color':
      return /水墨設色|水墨设色|設色|设色|彩墨|設彩|设彩/.test(medium)
    case 'brush':
      return /工筆|工笔|寫意|写意|gongbi|xieyi|fine-line/i.test(text)
    case 'modern':
      return /新水墨|現代水墨|现代水墨|New Ink|焦墨/i.test(text)
    case 'subject':
      return /山水|花鳥|花鸟|草蟲|草虫/.test(text)
    case 'script':
      return /書法|书法|calligraphy/i.test(text) || mediumFamilies(artist).length > 1
    default:
      return true
  }
}

export function familyMatches(artist: Artist, family: MediumFamily | 'all', sub: InkSub = 'all'): boolean {
  if (family === 'all') return true
  if (!mediumFamilies(artist).includes(family)) return false
  if (family === 'ink') return inkSubMatches(artist, sub)
  return true
}

function ancientText(artist: RegionInput): boolean {
  const text = [
    artist.era,
    artist.bio_short,
    artist.spld_summary,
    artist.dse_concept,
    ...(artist.themes ?? []),
    ...(artist.style_keywords ?? []),
  ]
    .filter(Boolean)
    .join('\n')
  return ANCIENT_TEXT.test(text)
}

function codeBucket(group: string): 'hk' | 'china' | 'ancient' | 'west' | null {
  if (group === 'HK_Local' || group === 'CN_HK') return 'hk'
  if (group === 'Western' || group === 'International') return 'west'
  if (
    group === 'CN_MingQing' ||
    /(?:^|_)(?:MingQing|SongYuan|Song|Yuan|Tang|Sui|Qin|Han|Ancient|PreModern|FiveDyn)(?:_|$)/i.test(group)
  ) {
    return 'ancient'
  }
  if (group === 'Chinese_Contemporary' || group.startsWith('CN_')) return 'china'
  return null
}

/** Student filter bucket. Codes stay in storage; this only chooses the label bucket. */
export function regionBucket(artist: RegionInput): Exclude<CultureBucket, 'all'> | 'other' {
  const group = artist.culture_group ?? ''
  const fromCode = group ? codeBucket(group) : null
  if (fromCode === 'hk' || fromCode === 'west' || fromCode === 'ancient') return fromCode
  if (ancientText(artist)) return 'ancient'
  if (fromCode === 'china') return 'china'
  if (!group && artist.region === 'west') return 'west'
  return 'other'
}

const REGION_KEY = {
  hk: 'ac.filter.region.hk',
  china: 'ac.filter.region.china',
  ancient: 'ac.filter.region.ancient',
  west: 'ac.filter.region.west',
} as const

export type StudentRegionKey = (typeof REGION_KEY)[keyof typeof REGION_KEY]

/** Message key for the student label. Unknown codes stay hidden. */
export function studentRegionKey(artist: RegionInput): StudentRegionKey | null {
  const bucket = regionBucket(artist)
  if (bucket === 'other') return null
  return REGION_KEY[bucket]
}
