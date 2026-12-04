/**
 * Cream / teal quest path.
 * Each unit keeps a path-side decorative slot: cream rounded rect, teal stroke.
 * A confirmed picture can sit inside that slot. The slot stays decorative.
 * Ground marks sit in the empty cream outside the path, the nodes, and these frames.
 */

import type { QuestPathPoint } from '../../lib/questPathLayout'
import { questLabelBox, questSceneBox } from '../../lib/questPathLayout'

const TEAL = '#0D9488'
const TEAL_LIP = '#0F766E'
const CREAM = '#FFF9E9'
const SAND = '#E7D3A4'
const SAND_LIGHT = '#F6EBD2'
const SAND_LIP = '#D3B67D'
const ISLAND = '#F5E9CE'
const WASH = '#E6F4F1'

const PATH_LIP_DROP = 6
const FRAME_LIP = 5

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

function curvePoint(from: QuestPathPoint, to: QuestPathPoint, t: number): QuestPathPoint {
  const midY = (from.y + to.y) / 2
  const u = 1 - t
  return {
    x: u * u * u * from.x + 3 * u * u * t * from.x + 3 * u * t * t * to.x + t * t * t * to.x,
    y: u * u * u * from.y + 3 * u * u * t * midY + 3 * u * t * t * midY + t * t * t * to.y,
  }
}

type Mark = { x: number; y: number; rx: number; ry: number }

function clusterMarks(spot: QuestPathPoint, outward: number): Mark[] {
  return [
    { x: spot.x - outward * 6, y: spot.y + 2, rx: 34, ry: 13 },
    { x: spot.x + outward * 8, y: spot.y + 7, rx: 20, ry: 8 },
    { x: spot.x + outward * 16, y: spot.y + 11, rx: 4.2, ry: 4.2 },
    { x: spot.x + outward * 8, y: spot.y - 10, rx: 3.1, ry: 3.1 },
    { x: spot.x + outward * 20, y: spot.y + 1, rx: 2.5, ry: 2.5 },
  ]
}

function marksHitBox(marks: Mark[], box: { x: number; y: number; w: number; h: number }, pad: number): boolean {
  const left = box.x - pad
  const right = box.x + box.w + pad
  const top = box.y - pad
  const bottom = box.y + box.h + pad
  return marks.some((mark) => mark.x + mark.rx > left && mark.x - mark.rx < right && mark.y + mark.ry > top && mark.y - mark.ry < bottom)
}

function marksHitRoad(marks: Mark[], points: QuestPathPoint[], road: number): boolean {
  for (let index = 0; index < points.length - 1; index++) {
    const from = points[index]
    const to = points[index + 1]
    for (let step = 0; step <= 28; step++) {
      const at = curvePoint(from, to, step / 28)
      const y = at.y + PATH_LIP_DROP
      for (const mark of marks) {
        const dx = (mark.x - at.x) / (mark.rx + 6)
        const dy = (mark.y - y) / (mark.ry + road / 2 + 6)
        if (dx * dx + dy * dy < 1) return true
      }
    }
  }
  return false
}

function clusterFits(spot: QuestPathPoint, outward: number, points: QuestPathPoint[], width: number, road: number, height: number): boolean {
  const marks = clusterMarks(spot, outward)
  if (marks.some((mark) => mark.x - mark.rx < 4 || mark.y - mark.ry < 4 || mark.x + mark.rx > width - 4 || mark.y + mark.ry > height - 4)) {
    return false
  }
  for (let index = 0; index < points.length; index++) {
    const scene = questSceneBox(index, points[index], width)
    const label = questLabelBox(points[index], width)
    const node = { x: points[index].x - 34, y: points[index].y - 34, w: 68, h: 68 }
    if (marksHitBox(marks, scene, 6)) return false
    if (marksHitBox(marks, label, 4)) return false
    if (marksHitBox(marks, node, 6)) return false
  }
  return !marksHitRoad(marks, points, road)
}

/**
 * Pocket on the side opposite the node, outside the path-side frame.
 * A wide frame has room beside the frame. A phone frame fills that side, so the pocket sits above it.
 */
function groundPocket(
  index: number,
  point: QuestPathPoint,
  points: QuestPathPoint[],
  width: number,
  road: number,
  height: number,
): { x: number; y: number; outward: number } {
  const scene = questSceneBox(index, point, width)
  const outward = index % 2 === 0 ? 1 : -1
  const anchorX = scene.x + (outward > 0 ? scene.w * 0.62 : scene.w * 0.38)
  const besideX = outward > 0 ? scene.x + scene.w + 64 : scene.x - 64
  const outerX = outward > 0 ? width - 70 : 70
  const ys = [scene.y - 28, scene.y + scene.h * 0.35, scene.y + 8, scene.y + scene.h + 32, point.y - 84]
  const raw: QuestPathPoint[] = []
  for (const y of ys) {
    raw.push({ x: anchorX, y })
    raw.push({ x: besideX, y })
    raw.push({ x: outerX, y })
  }
  for (const candidate of raw) {
    const spot = {
      x: Math.min(width - 48, Math.max(48, candidate.x)),
      y: Math.min(height - 28, Math.max(28, candidate.y)),
    }
    if (clusterFits(spot, outward, points, width, road, height)) return { ...spot, outward }
  }
  return {
    x: Math.min(width - 48, Math.max(48, anchorX)),
    y: Math.min(height - 28, Math.max(28, scene.y - 28)),
    outward,
  }
}

/** Soft terrain and pebbles in the empty S-curve. Painted under the road and the frames. */
function AmbientGroundDecor({
  points,
  width,
  road,
  height,
}: {
  points: QuestPathPoint[]
  width: number
  road: number
  height: number
}) {
  return (
    <g data-quest-ground="ambient" opacity={0.62}>
      {points.map((point, index) => {
        const spot = groundPocket(index, point, points, width, road, height)
        const { x, y, outward } = spot
        return (
          <g key={`ground-${point.y}`}>
            <ellipse cx={x - outward * 6} cy={y + 2} rx="34" ry="13" fill={ISLAND} />
            <ellipse cx={x + outward * 8} cy={y + 7} rx="20" ry="8" fill={WASH} />
            <circle cx={x + outward * 16} cy={y + 11} r="4.2" fill={SAND} />
            <circle cx={x + outward * 8} cy={y - 10} r="3.1" fill={TEAL} opacity="0.4" />
            <circle cx={x + outward * 20} cy={y + 1} r="2.5" fill={SAND_LIP} />
          </g>
        )
      })}
    </g>
  )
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
  const inset = 5
  return (
    <g data-quest-slot="empty">
      <rect x={x} y={y + FRAME_LIP} width={w} height={h} rx="16" fill={TEAL_LIP} />
      <rect x={x} y={y} width={w} height={h} rx="16" fill={CREAM} />
      <rect x={x + 4} y={y + 4} width={w - 8} height={h - 8} rx="13" fill="#FFFFFF" />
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
      <circle cx={x + 16} cy={y + 8} r="2.3" fill={SAND_LIP} />
      <circle cx={x + w - 16} cy={y + 8} r="2.3" fill={SAND_LIP} />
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
      <AmbientGroundDecor points={points} width={width} road={road} height={height} />
      <defs>
        {points.map((point, index) => {
          if (!frames[index]) return null
          const box = questSceneBox(index, point, width)
          const inset = 5
          return (
            <clipPath id={`quest-scene-${index}`} key={`clip-${point.y}`}>
              <rect x={box.x + inset} y={box.y + inset} width={box.w - inset * 2} height={box.h - inset * 2} rx="12" />
            </clipPath>
          )
        })}
      </defs>
      {d ? (
        <>
          <path
            d={d}
            fill="none"
            stroke={SAND_LIP}
            strokeWidth={road}
            strokeLinecap="round"
            strokeLinejoin="round"
            transform={`translate(0 ${PATH_LIP_DROP})`}
          />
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
