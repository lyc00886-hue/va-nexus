/**
 * Cream / teal quest path.
 * Each unit keeps a path-side decorative slot: cream rounded rect, teal stroke.
 * A confirmed picture can sit inside that slot. The slot stays decorative.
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

function SceneSlot({
  box,
  src,
  clipId,
}: {
  box: { x: number; y: number; w: number; h: number }
  src?: string
  clipId: string
}) {
  const { x, y, w, h } = box
  const inset = 3
  return (
    <g data-quest-slot="empty">
      <rect x={x} y={y} width={w} height={h} rx="16" fill={CREAM} />
      {src ? (
        <image
          href={src}
          x={x + inset}
          y={y + inset}
          width={w - inset * 2}
          height={h - inset * 2}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${clipId})`}
        />
      ) : null}
      <rect x={x} y={y} width={w} height={h} rx="16" fill="none" stroke={TEAL} strokeWidth="2" />
    </g>
  )
}

export function QuestPathArt({
  layout,
  frames = [],
}: {
  layout: { width: number; height: number; points: QuestPathPoint[] }
  frames?: readonly (string | undefined)[]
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
      <defs>
        {points.map((point, index) => {
          if (!frames[index]) return null
          const box = questSceneBox(index, point, width)
          const inset = 3
          return (
            <clipPath id={`quest-scene-${index}`} key={`clip-${point.y}`}>
              <rect x={box.x + inset} y={box.y + inset} width={box.w - inset * 2} height={box.h - inset * 2} rx="13" />
            </clipPath>
          )
        })}
      </defs>
      {d ? (
        <>
          <path d={d} fill="none" stroke={SAND} strokeWidth={road} strokeLinecap="round" strokeLinejoin="round" />
          <path d={d} fill="none" stroke={SAND_LIGHT} strokeWidth={road * (24 / 34)} strokeLinecap="round" strokeLinejoin="round" />
          <path d={d} fill="none" stroke={CREAM} strokeWidth={Math.max(2.2, road * (2.2 / 34))} strokeDasharray="7 11" strokeLinecap="round" />
        </>
      ) : null}
      {points.map((point, index) => (
        <SceneSlot
          key={`slot-${point.y}`}
          box={questSceneBox(index, point, width)}
          src={frames[index]}
          clipId={`quest-scene-${index}`}
        />
      ))}
    </svg>
  )
}
