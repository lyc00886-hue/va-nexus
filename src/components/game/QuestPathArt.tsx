/**
 * Cream / teal quest path.
 * Each unit keeps an empty illustration slot. Scene names are not painted onto every year.
 * Official pictures wait until they are confirmed for that unit.
 */

import type { QuestPathPoint } from '../../lib/questPathLayout'
import { questSceneBox } from '../../lib/questPathLayout'

const TEAL = '#0D9488'
const CREAM = '#FFF9E9'
const SAND = '#E7D3A4'
const SAND_LIGHT = '#F6EBD2'

function sandyPath(points: QuestPathPoint[]): string {
  if (points.length === 0) return ''
  let d = `M ${points[0].x} ${points[0].y}`
  for (let index = 0; index < points.length - 1; index++) {
    const from = points[index]
    const to = points[index + 1]
    const midY = (from.y + to.y) / 2
    d += ` C ${from.x} ${midY} ${to.x} ${midY} ${to.x} ${to.y}`
  }
  return d
}

function EmptySlot({ box }: { box: { x: number; y: number; w: number; h: number } }) {
  const { x, y, w, h } = box
  return (
    <g data-quest-slot="empty" transform={`translate(${x} ${y})`}>
      <rect width={w} height={h} rx="16" fill={CREAM} stroke={TEAL} strokeWidth="2" />
    </g>
  )
}

export function QuestPathArt({
  layout,
}: {
  layout: { width: number; height: number; points: QuestPathPoint[] }
}) {
  const { width, height, points } = layout
  const d = sandyPath(points)
  const wide = width > 360
  const road = wide ? 34 * Math.max(1, Math.min(1.85, Math.sqrt(width / 360))) : 34
  return (
    <svg
      data-quest-art="path"
      data-quest-density="slots"
      viewBox={`0 0 ${width} ${height}`}
      className="block h-auto w-full"
      aria-hidden
    >
      <rect width={width} height={height} fill={CREAM} />
      {d ? (
        <>
          <path d={d} fill="none" stroke={SAND} strokeWidth={road} strokeLinecap="round" strokeLinejoin="round" />
          <path d={d} fill="none" stroke={SAND_LIGHT} strokeWidth={road * (24 / 34)} strokeLinecap="round" strokeLinejoin="round" />
          <path d={d} fill="none" stroke={CREAM} strokeWidth={Math.max(2.2, road * (2.2 / 34))} strokeDasharray="7 11" strokeLinecap="round" />
        </>
      ) : null}
      {points.map((point, index) => (
        <EmptySlot key={`slot-${point.y}`} box={questSceneBox(index, point, width)} />
      ))}
    </svg>
  )
}
