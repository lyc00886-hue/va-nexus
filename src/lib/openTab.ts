import type { TabId } from '../types'

export const OPEN_TAB_EVENT = 'va-nexus:open-tab'
export const OPEN_ARTIST_EVENT = 'va-nexus:open-artist'
export const OPEN_LIBRARY_QUERY_EVENT = 'va-nexus:open-library-query'

const OPEN_ARTIST_FLAG = 'va-nexus:open-artist-once'
const OPEN_LIBRARY_QUERY_FLAG = 'va-nexus:open-library-query-once'

const STUDENT_TABS: readonly TabId[] = ['map', 'research', 'portfolio', 'library', 'practice', 'homework', 'achievements']

export function requestOpenTab(tab: TabId) {
  if (!STUDENT_TABS.includes(tab)) return
  window.dispatchEvent(new CustomEvent(OPEN_TAB_EVENT, { detail: tab }))
}

export function isStudentTab(value: unknown): value is TabId {
  return typeof value === 'string' && STUDENT_TABS.includes(value as TabId)
}

function stash(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value)
  } catch {
    /* private mode */
  }
}

function take(key: string): string | null {
  try {
    const value = sessionStorage.getItem(key)
    if (value) sessionStorage.removeItem(key)
    return value
  } catch {
    return null
  }
}

/** Open the library on one artist. Works before the library tab is mounted. */
export function requestOpenArtist(artistId: string) {
  const id = artistId.trim()
  if (!id) return
  stash(OPEN_ARTIST_FLAG, id)
  requestOpenTab('library')
  window.dispatchEvent(new CustomEvent(OPEN_ARTIST_EVENT, { detail: id }))
}

/** Open the library with a search already filled. */
export function requestOpenLibraryQuery(query: string) {
  stash(OPEN_LIBRARY_QUERY_FLAG, query)
  requestOpenTab('library')
  window.dispatchEvent(new CustomEvent(OPEN_LIBRARY_QUERY_EVENT, { detail: query }))
}

export function takePendingArtist(): string | null {
  return take(OPEN_ARTIST_FLAG)
}

export function takePendingLibraryQuery(): string | null {
  return take(OPEN_LIBRARY_QUERY_FLAG)
}
