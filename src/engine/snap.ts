import type { Vec2, Vec3 } from '@/types'

export interface SnapOptions {
  baseStep?: number
  cameraDistance?: number
}

/**
 * Free movement like Revit: the cursor follows the mouse, rounded to 1 cm. Precision comes
 * from snapping to references (corners, wall axes, columns), not from a coarse grid.
 */
export const FREE_STEP = 0.01
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function getSnapStep(_cameraDistance: number, _baseStep = 1): number {
  return FREE_STEP
}

export function snapValue(value: number, step: number): number {
  // `|| 0` turns -0 into 0 so coordinates never display as "-0,00".
  return Math.round(value / step) * step || 0
}

export function snapPoint2(
  point: Vec2,
  cameraDistance = 30,
  baseStep = 1,
): Vec2 {
  const step = getSnapStep(cameraDistance, baseStep)
  return [snapValue(point[0], step), snapValue(point[1], step)]
}

export function snapWorldToGrid(
  world: Vec3,
  cameraDistance = 30,
  baseStep = 1,
): Vec2 {
  return snapPoint2([world[0], world[2]], cameraDistance, baseStep)
}

export function worldToGrid(world: Vec3): Vec2 {
  return [world[0], world[2]]
}

export function gridToWorld(grid: Vec2, y = 0): Vec3 {
  return [grid[0], y, grid[1]]
}

export type SnapKind = 'grid' | 'vertex' | 'edge'

export interface SceneSnap {
  point: Vec2
  kind: SnapKind
}

/**
 * A snappable vertex — or, with `segmentTo`, a snappable line (wall axis) — and the world
 * heights where it is drawn (e.g. wall base and top).
 */
export interface SnapCandidate {
  point: Vec2
  segmentTo?: Vec2
  heights: number[]
}

/** Projects a world point to screen pixels relative to the canvas (null if behind camera). */
export type ScreenProjector = (world: Vec3) => [number, number] | null

const SNAP_PIXELS = 14

/**
 * Snap to the nearest existing vertex (wall endpoints, floor corners, draft points),
 * measured on screen so a wall's visible top corner snaps as well as its base;
 * otherwise fall back to the LOD grid.
 */
export function snapToScene(
  world: Vec3,
  cameraDistance: number,
  candidates: SnapCandidate[],
  screen?: { cursor: [number, number]; project: ScreenProjector },
): SceneSnap {
  let best: Vec2 | null = null
  if (screen) {
    let bestPx = SNAP_PIXELS
    for (const c of candidates) {
      if (c.segmentTo) continue
      for (const h of c.heights) {
        const p = screen.project([c.point[0], h, c.point[1]])
        if (!p) continue
        const d = Math.hypot(p[0] - screen.cursor[0], p[1] - screen.cursor[1])
        if (d < bestPx) {
          bestPx = d
          best = c.point
        }
      }
    }
    if (!best) {
      const edge = snapToEdge(candidates, cameraDistance, screen)
      if (edge) return { point: edge, kind: 'edge' }
    }
  } else {
    let bestDist = Math.max(0.2, getSnapStep(cameraDistance) * 0.6)
    for (const c of candidates) {
      if (c.segmentTo) continue
      const d = Math.hypot(c.point[0] - world[0], c.point[1] - world[2])
      if (d < bestDist) {
        bestDist = d
        best = c.point
      }
    }
  }
  if (best) return { point: [best[0], best[1]], kind: 'vertex' }
  return { point: snapWorldToGrid(world, cameraDistance), kind: 'grid' }
}

/** Nearest point on a wall axis under the cursor, rounded along the wall to the grid step. */
function snapToEdge(
  candidates: SnapCandidate[],
  cameraDistance: number,
  screen: { cursor: [number, number]; project: ScreenProjector },
): Vec2 | null {
  let best: Vec2 | null = null
  let bestPx = SNAP_PIXELS * 0.7
  const step = getSnapStep(cameraDistance)
  for (const c of candidates) {
    const b = c.segmentTo
    if (!b) continue
    const a = c.point
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (length < 1e-6) continue
    for (const h of c.heights) {
      const pa = screen.project([a[0], h, a[1]])
      const pb = screen.project([b[0], h, b[1]])
      if (!pa || !pb) continue
      const dx = pb[0] - pa[0]
      const dy = pb[1] - pa[1]
      const len2 = dx * dx + dy * dy
      if (len2 < 1) continue
      const t = Math.max(0, Math.min(1, ((screen.cursor[0] - pa[0]) * dx + (screen.cursor[1] - pa[1]) * dy) / len2))
      const d = Math.hypot(pa[0] + t * dx - screen.cursor[0], pa[1] + t * dy - screen.cursor[1])
      if (d < bestPx) {
        bestPx = d
        const along = Math.min(length, snapValue(t * length, step))
        best = [a[0] + ((b[0] - a[0]) * along) / length, a[1] + ((b[1] - a[1]) * along) / length]
      }
    }
  }
  return best
}
