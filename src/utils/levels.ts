import type { ElementPlacement, Level } from '@/types'
import { createId } from '@/utils/id'

export const MAX_LEVELS = 5
export const DEFAULT_STORY_HEIGHT = 3

const LEVEL_NAMES = [
  'Térreo',
  '1º Pavimento',
  '2º Pavimento',
  '3º Pavimento',
  '4º Pavimento',
]

export function createDefaultLevels(): Level[] {
  return [
    {
      id: createId('lvl'),
      name: LEVEL_NAMES[0],
      elevation: 0,
      height: DEFAULT_STORY_HEIGHT,
      index: 0,
    },
  ]
}

/** Rebuild absolute elevations from the ground level upward. */
export function recomputeElevations(levels: Level[]): Level[] {
  const sorted = [...levels].sort((a, b) => a.index - b.index)
  let elevation = sorted[0]?.elevation ?? 0
  return sorted.map((level, i) => {
    if (i === 0) {
      elevation = level.elevation
      return { ...level, index: 0, elevation }
    }
    elevation = elevation + sorted[i - 1].height
    return { ...level, index: i, elevation }
  })
}

export function addLevelAbove(levels: Level[]): Level[] | null {
  if (levels.length >= MAX_LEVELS) return null
  const sorted = recomputeElevations(levels)
  const last = sorted[sorted.length - 1]
  const nextIndex = sorted.length
  const next: Level = {
    id: createId('lvl'),
    name: LEVEL_NAMES[nextIndex] ?? `Pavimento ${nextIndex}`,
    elevation: last.elevation + last.height,
    height: DEFAULT_STORY_HEIGHT,
    index: nextIndex,
  }
  return recomputeElevations([...sorted, next])
}

export function removeTopLevel(levels: Level[]): Level[] | null {
  if (levels.length <= 1) return null
  const sorted = [...levels].sort((a, b) => a.index - b.index)
  return recomputeElevations(sorted.slice(0, -1))
}

export function getLevelElevation(
  levels: Level[],
  levelId: string | undefined,
): number {
  if (!levelId) return 0
  return levels.find((l) => l.id === levelId)?.elevation ?? 0
}

export function getElementWorldElevation(
  levels: Level[],
  placement: ElementPlacement | undefined,
): number {
  const base = getLevelElevation(levels, placement?.levelId)
  return base + (placement?.offset ?? 0)
}

export function defaultPlacement(levelId: string): ElementPlacement {
  return { levelId, offset: 0 }
}
