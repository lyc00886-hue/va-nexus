/**
 * Issued pack art is served from public/images.
 * Four Met files stay in the pack folder and are never mounted.
 * Decorative frames under images/frames/ stay available for slides.
 * They are not student unit covers.
 */
import { pathSideFrame } from '../content/unitVisuals'
import { coverFromUnit } from './f4Media'

export const UNMOUNTED_PACK_IMAGES = ['met-42440.jpg', 'met-435887.jpg', 'met-45682.jpg', 'met-459214.jpg'] as const

const UNMOUNTED = new Set<string>(UNMOUNTED_PACK_IMAGES)
const FRAME_PREFIX = 'images/frames/'

/** Public path for a pack-relative image, or undefined when it must not mount. */
export function issuedPackPublicPath(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const path = value.trim().replace(/^\/+/, '')
  const match = /^images\/(pd|frames)\/([A-Za-z0-9._-]+)$/.exec(path)
  if (!match || UNMOUNTED.has(match[2])) return undefined
  return `/${path}`
}

function packRelative(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value.trim().replace(/^\/+/, '')
}

/** images/frames/* is a decorative frame, never a student cover. */
export function isFrameCoverPath(value: unknown): boolean {
  return packRelative(value).startsWith(FRAME_PREFIX)
}

function withCredit(
  coverImage: string,
  coverCredit: unknown,
): { coverImage: string; coverCredit?: string } {
  const credit = typeof coverCredit === 'string' ? coverCredit.trim() : ''
  return credit ? { coverImage, coverCredit: credit } : { coverImage }
}

function lessonRow(id: string): boolean {
  return /-L\d+$/.test(id)
}

/**
 * Homemade plate for a frame that was filed as a cover.
 * Forms 4–6 keep a plate named for the unit or lesson id.
 * The Form 5 and Form 6 first-unit plates are wide cream fields, so a circular
 * crop hides the picture. Those two units use the square path illustration.
 */
function homemadePlate(id: string): string | undefined {
  if (id.startsWith('F4-')) return `/content/learning-map-illustrations/f4-covers/${id}.png`
  if (id.startsWith('F5-')) return `/content/learning-map-illustrations/f5-covers/${id}.png`
  if (id.startsWith('F6-')) return `/content/learning-map-illustrations/f6-covers/${id}.png`
  return undefined
}

function framePlate(id: string): string | undefined {
  if (id === 'F5-U1-ORIENT' || id === 'F6-U1-ORIENT') return pathSideFrame(id)
  return homemadePlate(id)
}

/** Issued pack covers, then the existing illustration-pack covers. Frames are refused. */
export function coverForStudent(unit: { id?: unknown; coverImage?: unknown; coverCredit?: unknown }): {
  coverImage?: string
  coverCredit?: string
} {
  const id = typeof unit.id === 'string' ? unit.id.trim() : ''
  if (!isFrameCoverPath(unit.coverImage)) {
    const issued = issuedPackPublicPath(unit.coverImage)
    if (issued) return withCredit(issued, unit.coverCredit)
    return coverFromUnit(unit)
  }
  const plate = framePlate(id)
  if (plate) {
    const resolved = coverFromUnit({ coverImage: plate })
    if (resolved.coverImage) return resolved
  }
  if (lessonRow(id)) {
    const issued = issuedPackPublicPath(unit.coverImage)
    if (issued) return withCredit(issued, unit.coverCredit)
  }
  const side = id ? pathSideFrame(id) : undefined
  if (side) {
    const resolved = coverFromUnit({ coverImage: side })
    if (resolved.coverImage) return resolved
  }
  return {}
}
