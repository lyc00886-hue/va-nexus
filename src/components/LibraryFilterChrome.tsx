import { ChevronDown, ChevronUp, Search } from 'lucide-react'
import { useState, type RefObject } from 'react'
import { t, type MessageKey } from '../i18n'
import type { CultureBucket, InkSub, MediumFamily } from '../lib/mediumTaxonomy'

const REGIONS: { id: CultureBucket; key: MessageKey }[] = [
  { id: 'all', key: 'ac.filter.region.all' },
  { id: 'hk', key: 'ac.filter.region.hk' },
  { id: 'china', key: 'ac.filter.region.china' },
  { id: 'ancient', key: 'ac.filter.region.ancient' },
  { id: 'west', key: 'ac.filter.region.west' },
]

const FAMILIES: { id: MediumFamily | 'all'; key: MessageKey }[] = [
  { id: 'all', key: 'ac.filter.medium.all' },
  { id: 'ink', key: 'ac.filter.family.ink' },
  { id: 'painting', key: 'ac.filter.family.painting' },
  { id: 'print', key: 'ac.filter.family.print' },
  { id: 'sculpture', key: 'ac.filter.family.sculpture' },
  { id: 'installation', key: 'ac.filter.family.installation' },
  { id: 'photo', key: 'ac.filter.family.photo' },
  { id: 'conceptual', key: 'ac.filter.family.conceptual' },
]

const SUBS: { id: InkSub; key: MessageKey }[] = [
  { id: 'all', key: 'ac.filter.sub.ink.all' },
  { id: 'color', key: 'ac.filter.sub.ink.color' },
  { id: 'brush', key: 'ac.filter.sub.ink.brush' },
  { id: 'modern', key: 'ac.filter.sub.ink.modern' },
  { id: 'subject', key: 'ac.filter.sub.ink.subject' },
  { id: 'script', key: 'ac.filter.sub.ink.script' },
]

const RESET_CLASS =
  'rounded-full border border-[#E85D4C] bg-white px-3 py-1 text-xs font-semibold text-[#E85D4C]'

function pillClass(on: boolean) {
  return on
    ? 'shrink-0 rounded-full bg-[#0D9488] px-3 py-1.5 text-xs font-semibold text-[#FFF9E9]'
    : 'shrink-0 rounded-full border border-[#0D9488] bg-[#FFF9E9] px-3 py-1.5 text-xs font-semibold text-[#1E293B]'
}

export function LibraryFilterChrome({
  query,
  onQuery,
  onSearchFocus,
  region,
  onRegion,
  family,
  onFamily,
  inkSub,
  onInkSub,
  listOpen,
  onToggleList,
  filteredCount,
  totalCount,
  phone,
  listToggleRef,
}: {
  query: string
  onQuery: (value: string) => void
  onSearchFocus: () => void
  region: CultureBucket
  onRegion: (value: CultureBucket) => void
  family: MediumFamily | 'all'
  onFamily: (value: MediumFamily | 'all') => void
  inkSub: InkSub
  onInkSub: (value: InkSub) => void
  listOpen: boolean
  onToggleList: () => void
  filteredCount: number
  totalCount: number
  phone: boolean
  listToggleRef: RefObject<HTMLButtonElement | null>
}) {
  const [filtersOpen, setFiltersOpen] = useState(false)
  const filtersOn = query.trim() !== '' || region !== 'all' || family !== 'all' || inkSub !== 'all'
  const pillsVisible = listOpen && (!phone || filtersOpen)

  function resetFilters() {
    onQuery('')
    onRegion('all')
    onFamily('all')
    onInkSub('all')
  }

  const badges: { id: string; label: string }[] = []
  const typed = query.trim()
  if (typed) badges.push({ id: 'query', label: typed })
  if (region !== 'all') {
    const item = REGIONS.find((entry) => entry.id === region)
    if (item) badges.push({ id: `region-${item.id}`, label: t(item.key) })
  }
  if (family !== 'all') {
    const item = FAMILIES.find((entry) => entry.id === family)
    if (item) badges.push({ id: `family-${item.id}`, label: t(item.key) })
  }
  if (family === 'ink' && inkSub !== 'all') {
    const item = SUBS.find((entry) => entry.id === inkSub)
    if (item) badges.push({ id: `ink-${item.id}`, label: t(item.key) })
  }

  return (
    <div className="space-y-2" data-testid="library-filter-chrome">
      <div className="flex items-end gap-2">
        <label className="min-w-0 flex-1 text-sm">
          {listOpen ? (
            <span className="mb-1 block text-xs font-medium text-[#0D9488]">{t('ac.search')}</span>
          ) : null}
          <span className="relative block">
            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#0D9488]">
              <Search className="h-4 w-4" aria-hidden />
            </span>
            <input
              type="search"
              value={query}
              aria-label={t('ac.search')}
              onChange={(event) => onQuery(event.target.value)}
              onFocus={onSearchFocus}
              placeholder={t('ac.search.ph')}
              className="w-full rounded-xl border border-[#8ECFC9] bg-white py-2 pl-8 pr-3 text-sm text-[#1E293B] shadow-sm focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#8ECFC9]"
            />
          </span>
        </label>
        <button
          ref={listToggleRef}
          type="button"
          aria-expanded={listOpen}
          aria-controls="artist-list-panel"
          onClick={onToggleList}
          className={
            listOpen
              ? 'inline-flex shrink-0 items-center justify-center gap-1 rounded-full border border-[#0D9488] bg-white px-3 py-2 text-xs font-semibold text-[#1E293B] hover:bg-[#FFF9E9]'
              : 'inline-flex shrink-0 items-center gap-1 rounded-full bg-[#0D9488] px-3 py-2 text-xs font-semibold text-white shadow hover:bg-[#0f766e]'
          }
        >
          {listOpen ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden />
              {t('ac.list.hide')}
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden />
              {t('ac.list.show', { n: filteredCount })}
            </>
          )}
        </button>
      </div>

      {listOpen && phone ? (
        <div className="flex flex-wrap items-center gap-1.5" data-testid="library-filter-fold-row">
          <button
            type="button"
            data-testid="library-filter-fold"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((open) => !open)}
            className="rounded-full border border-[#0D9488] bg-white px-3 py-1.5 text-xs font-semibold text-[#1E293B]"
          >
            {filtersOpen ? t('ac.filter.foldCollapse') : t('ac.filter.foldExpand')}
          </button>
          {!filtersOpen && filtersOn
            ? badges.map((badge) => (
                <span
                  key={badge.id}
                  data-testid="library-filter-badge"
                  className="max-w-full truncate rounded-full border border-[#0D9488] bg-[#FFF9E9] px-2 py-0.5 text-[11px] font-semibold text-[#1E293B]"
                >
                  {badge.label}
                </span>
              ))
            : null}
          {!filtersOpen && filtersOn ? (
            <button type="button" onClick={resetFilters} className={RESET_CLASS}>
              {t('ac.filter.reset')}
            </button>
          ) : null}
        </div>
      ) : null}

      {pillsVisible ? (
        <div className="space-y-2" data-testid="library-filter-pills">
          <div
            role="group"
            aria-label={t('ac.filter.region')}
            data-testid="library-filter-region"
            className="flex w-full flex-wrap gap-1.5"
          >
            {REGIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={region === item.id}
                onClick={() => onRegion(item.id)}
                className={pillClass(region === item.id)}
              >
                {t(item.key)}
              </button>
            ))}
          </div>
          <div
            role="group"
            aria-label={t('ac.filter.medium')}
            data-testid="library-filter-medium"
            className="flex w-full flex-wrap gap-1.5"
          >
            {FAMILIES.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={family === item.id}
                onClick={() => onFamily(item.id)}
                className={pillClass(family === item.id)}
              >
                {t(item.key)}
              </button>
            ))}
          </div>
          {family === 'ink' ? (
            <div
              data-testid="library-ink-subs"
              role="group"
              aria-label={t('ac.filter.family.ink')}
              className="flex w-full flex-wrap gap-1.5"
            >
              {SUBS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={inkSub === item.id}
                  onClick={() => onInkSub(item.id)}
                  className={pillClass(inkSub === item.id)}
                >
                  {t(item.key)}
                </button>
              ))}
            </div>
          ) : null}
          {phone && filtersOn ? (
            <div className="flex flex-wrap items-center gap-2" data-testid="library-filter-summary">
              <p className="text-xs font-semibold text-[#1E293B]">
                {t('ac.filter.summary', { n: filteredCount, total: totalCount })}
              </p>
              <button type="button" onClick={resetFilters} className={RESET_CLASS}>
                {t('ac.filter.reset')}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {!listOpen ? (
        <div className="flex flex-wrap items-center gap-2" data-testid="library-collapsed-summary">
          {filtersOn ? (
            <>
              <p className="text-xs font-semibold text-[#1E293B]">
                {t('ac.filter.summary', { n: filteredCount, total: totalCount })}
              </p>
              <button type="button" onClick={resetFilters} className={RESET_CLASS}>
                {t('ac.filter.reset')}
              </button>
            </>
          ) : (
            <p className="text-xs text-teal-700/70">{t('ac.results', { n: filteredCount })}</p>
          )}
        </div>
      ) : null}
    </div>
  )
}
