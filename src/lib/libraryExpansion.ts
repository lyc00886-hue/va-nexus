/**
 * 官方 production、preview、本機都用瀏覽器追加已核對 Track A 種子；呢度唔寫入 Supabase。
 */
import type { Artist } from '../types'
import { mediumFamilies } from './mediumTaxonomy.ts'
import { parseArtistMedia, type ArtistMedia } from './artistMedia.ts'

declare const __VERCEL_ENV__: string | undefined

export type ExpansionLocale = 'en' | 'zh-Hant' | 'zh-Hans'

export type ExpansionArtistRow = {
  artist_id: string
  name_zh_en: string
  name_zh_hans?: string | null
  culture_group: string
  origin: string
  origin_en: string
  source_url: string
  search_aliases?: string[]
  wikidata_qid?: string
  track?: string
}

export type ExpansionMediaRow = {
  id: string
  artist_id: string
  kind: 'portrait' | 'artwork'
  status: 'ok' | 'needs_review' | 'no_legal_image'
  image_url: string | null
  source_url: string | null
  license: string | null
  credit: string | null
  title_en: string | null
  title_zh_hant: string | null
  title_zh_hans: string | null
  year: number | null
  sort_order: number
  /** Readable year or year range after date-QS cleanup. Shown instead of `year` when set. */
  date_label?: string | null
  /** Cleveland lone "attributed to" rows. Student caption is artwork.attribution.ascribed. */
  attribution?: 'ascribed' | null
}

export type OriginBackfill = {
  artist_id: string
  origin: string
  origin_en: string
}

export type ExpansionFile = {
  version: number
  track_a_count: number
  wave1_count: number
  wave2_count: number
  honest_gap: number
  /** Issued wave label for the honest 105. Track A counts stay the already-live 500 split. */
  verified_105_wave: string
  verified_105_count: number
  /** Issued wave label for the honest 269. Track A header counts stay 500, 126, 374. */
  verified_269_wave: string
  verified_269_count: number
  artists: ExpansionArtistRow[]
  media: ExpansionMediaRow[]
  origin_backfill: OriginBackfill[]
}

function readVercelEnv(): string {
  if (typeof __VERCEL_ENV__ !== 'string') return ''
  return __VERCEL_ENV__
}

/** Production, preview, and local load the seed. `disabled` and `off` stay off. */
export function libraryExpansionEnabled(vercelEnv = readVercelEnv()): boolean {
  return vercelEnv !== 'disabled' && vercelEnv !== 'off'
}

let seedPromise: Promise<ExpansionFile | null> | null = null

export function loadExpansionSeed(): Promise<ExpansionFile | null> {
  if (!libraryExpansionEnabled()) return Promise.resolve(null)
  if (!seedPromise) {
    seedPromise = import('../data/track-a-expansion.json', { with: { type: 'json' } })
      .then((mod) => {
        const file = (mod as { default?: ExpansionFile }).default ?? (mod as unknown as ExpansionFile)
        return file?.artists ? file : null
      })
      .catch(() => null)
  }
  return seedPromise
}

function parseNameZhEn(nameZhEn: string): { nameZh: string | null; nameEn: string } {
  const text = nameZhEn.trim()
  const matched = text.match(/^(.+?)\s*[（(]\s*([^）)]+)\s*[）)]\s*$/)
  if (matched) return { nameZh: matched[1].trim() || null, nameEn: matched[2].trim() }
  let ascii = true
  for (const ch of text) {
    if (ch.charCodeAt(0) > 127) {
      ascii = false
      break
    }
  }
  if (ascii) return { nameZh: null, nameEn: text }
  return { nameZh: text, nameEn: text }
}

function normZh(value: string): string {
  return value.replace(/[·・.\s／/]/g, '').toLowerCase()
}

function normEn(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function regionOf(cultureGroup: string): 'east' | 'west' {
  return cultureGroup.toLowerCase().includes('west') ? 'west' : 'east'
}

export function expansionArtist(row: ExpansionArtistRow, locale: ExpansionLocale): Artist {
  const { nameZh, nameEn } = parseNameZhEn(row.name_zh_en)
  return {
    id: row.artist_id,
    name_en: nameEn,
    name_zh: nameZh,
    name_zh_hans: row.name_zh_hans?.trim() || null,
    region: regionOf(row.culture_group),
    era: null,
    medium: locale === 'en' ? row.origin_en : row.origin,
    themes: [],
    style_keywords: [],
    bio_short: null,
    image_url: null,
    source_url: row.source_url,
    culture_group: row.culture_group,
    search_aliases: row.search_aliases ?? [],
  }
}

function patchOrigin(artist: Artist, backfill: readonly OriginBackfill[], locale: ExpansionLocale): Artist {
  const row = backfill.find((item) => item.artist_id === artist.id)
  if (!row) return artist
  if (locale === 'en' && mediumFamilies(artist).length > 0) return artist
  return { ...artist, medium: locale === 'en' ? row.origin_en : row.origin }
}

/** Append checked Track A rows. Skip any name or id already on the live list. */
export function applyLibraryExpansion(artists: Artist[], seed: ExpansionFile, locale: ExpansionLocale): Artist[] {
  const patched = artists.map((artist) => patchOrigin(artist, seed.origin_backfill, locale))
  const seenId = new Set(patched.map((artist) => artist.id))
  const seenZh = new Set(patched.map((artist) => (artist.name_zh ? normZh(artist.name_zh) : '')).filter(Boolean))
  const seenEn = new Set(patched.map((artist) => normEn(artist.name_en)).filter(Boolean))
  const extra: Artist[] = []
  for (const row of seed.artists) {
    if (seenId.has(row.artist_id)) continue
    const { nameZh, nameEn } = parseNameZhEn(row.name_zh_en)
    if (nameZh && seenZh.has(normZh(nameZh))) continue
    if (nameEn && seenEn.has(normEn(nameEn))) continue
    const artist = expansionArtist(row, locale)
    extra.push(artist)
    seenId.add(artist.id)
    if (nameZh) seenZh.add(normZh(nameZh))
    if (nameEn) seenEn.add(normEn(nameEn))
  }
  return [...patched, ...extra]
}

export function mergeExpansionMedia(existing: readonly ArtistMedia[], seed: ExpansionFile): ArtistMedia[] {
  const occupied = new Set(existing.map((row) => row.artist_id))
  const extra: ArtistMedia[] = []
  for (const row of seed.media) {
    if (occupied.has(row.artist_id)) continue
    const parsed = parseArtistMedia(row)
    if (parsed) extra.push(parsed)
  }
  return [...existing, ...extra]
}
