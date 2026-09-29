import type { ElementRecord, Vec2, Vec3 } from '@/types'
import { distance2 } from '@/geometry/polygon'

export interface WallProps {
  height: number
  thickness: number
  material: string
  color: string
  finish: string
  start: Vec2
  end: Vec2
}

export function getWallProps(el: ElementRecord): WallProps {
  const p = el.props
  return {
    height: Number(p.height ?? 2.8),
    thickness: Number(p.thickness ?? 0.15),
    material: String(p.material ?? 'bloco_ceramico'),
    color: String(p.color ?? '#d6d3d1'),
    finish: String(p.finish ?? 'reboco'),
    start: (p.start as Vec2) ?? [0, 0],
    end: (p.end as Vec2) ?? [1, 0],
  }
}

export function wallLength(start: Vec2, end: Vec2): number {
  return distance2(start, end)
}

export function wallDirection(start: Vec2, end: Vec2): Vec2 {
  const len = wallLength(start, end) || 1
  return [(end[0] - start[0]) / len, (end[1] - start[1]) / len]
}

export function wallNormal(start: Vec2, end: Vec2): Vec2 {
  const [dx, dz] = wallDirection(start, end)
  return [-dz, dx]
}

export function wallCenter(start: Vec2, end: Vec2): Vec3 {
  return [(start[0] + end[0]) / 2, 0, (start[1] + end[1]) / 2]
}

export function wallYaw(start: Vec2, end: Vec2): number {
  return Math.atan2(end[0] - start[0], end[1] - start[1])
}

/** Project a world XZ point onto wall segment; returns t in [0,1] and distance */
export function projectOntoWall(
  point: Vec2,
  start: Vec2,
  end: Vec2,
): { t: number; dist: number; point: Vec2 } {
  const dx = end[0] - start[0]
  const dz = end[1] - start[1]
  const len2 = dx * dx + dz * dz || 1
  let t = ((point[0] - start[0]) * dx + (point[1] - start[1]) * dz) / len2
  t = Math.max(0, Math.min(1, t))
  const onWall: Vec2 = [start[0] + t * dx, start[1] + t * dz]
  const dist = distance2(point, onWall)
  return { t, dist, point: onWall }
}
