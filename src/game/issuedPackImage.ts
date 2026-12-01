/**
 * Issued pack art is served from public/images.
 * Four Met files stay in the pack folder and are never mounted.
 */
import { coverFromUnit } from './f4Media'

export const UNMOUNTED_PACK_IMAGES = ['met-42440.jpg', 'met-435887.jpg', 'met-45682.jpg', 'met-459214.jpg'] as const

const UNMOUNTED = new Set<string>(UNMOUNTED_PACK_IMAGES)

/** Public path for a pack-relative image, or undefined when it must not mount. */
export function issuedPackPublicPath(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const path = value.trim().replace(/^\/+/, '')
  const match = /^images\/(pd|frames)\/([A-Za-z0-9._-]+)$/.exec(path)
  if (!match || UNMOUNTED.has(match[2])) return undefined
  return `/${path}`
}

/** Issued pack covers, then the existing illustration-pack covers. */
export function coverForStudent(unit: { coverImage?: unknown; coverCredit?: unknown }): {
  coverImage?: string
  coverCredit?: string
} {
  const issued = issuedPackPublicPath(unit.coverImage)
  if (!issued) return coverFromUnit(unit)
  const credit = typeof unit.coverCredit === 'string' ? unit.coverCredit.trim() : ''
  return credit ? { coverImage: issued, coverCredit: credit } : { coverImage: issued }
}
