/** Names past this count stay folded until the student asks for the rest. */
export const SAVED_ARTIST_VISIBLE_CAP = 3

export function savedArtistWindow(total: number, expanded: boolean): {
  visible: number
  hidden: number
  control: boolean
} {
  const count = Math.max(0, total)
  const control = count > SAVED_ARTIST_VISIBLE_CAP
  const visible = control && !expanded ? SAVED_ARTIST_VISIBLE_CAP : count
  return {
    visible,
    hidden: control ? count - SAVED_ARTIST_VISIBLE_CAP : 0,
    control,
  }
}
