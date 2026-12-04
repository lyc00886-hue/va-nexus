import { ChevronDown, ChevronUp, Search } from 'lucide-react'
import type { RefObject } from 'react'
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
  showPills,
  showPhoneSummary,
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
  showPills: boolean
  showPhoneSummary: boolean
  listToggleRef: RefObject<HTMLButtonElement | null>
}) {
  const filtersOn = query.trim() !== '' || region !== 'all' || family !== 'all' || inkSub !== 'all'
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

      {showPills ? (
        <div className="space-y-2">
          <div
            data-testid="library-filter-pills"
            className="flex gap-1.5 overflow-x-auto pb-1 max-sm:flex-nowrap sm:flex-wrap"
          >
            <div role="group" aria-label={t('ac.filter.region')} className="contents">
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
            <div role="group" aria-label={t('ac.filter.medium')} className="contents">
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
          </div>
          {family === 'ink' ? (
            <div
              data-testid="library-ink-subs"
              role="group"
              aria-label={t('ac.filter.family.ink')}
              className="flex gap-1.5 overflow-x-auto pb-1 max-sm:flex-nowrap sm:flex-wrap"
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
          {showPhoneSummary && filtersOn ? (
            <div className="flex flex-wrap items-center gap-2 sm:hidden" data-testid="library-filter-summary">
              <p className="text-xs font-semibold text-[#1E293B]">
                {t('ac.filter.summary', { n: filteredCount, total: totalCount })}
              </p>
              <button
                type="button"
                onClick={() => {
                  onQuery('')
                  onRegion('all')
                  onFamily('all')
                  onInkSub('all')
                }}
                className="rounded-full border border-[#E85D4C] bg-white px-3 py-1 text-xs font-semibold text-[#E85D4C]"
              >
                {t('ac.filter.reset')}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
