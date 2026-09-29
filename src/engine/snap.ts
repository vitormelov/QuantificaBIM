import type { Vec2, Vec3 } from '@/types'

export interface SnapOptions {
  baseStep?: number
  cameraDistance?: number
}

/** LOD-aware snap: 1m far, 0.5m mid, 0.25m close */
export function getSnapStep(cameraDistance: number, baseStep = 1): number {
  if (cameraDistance < 8) return baseStep * 0.25
  if (cameraDistance < 20) return baseStep * 0.5
  return baseStep
}

export function snapValue(value: number, step: number): number {
  return Math.round(value / step) * step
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
