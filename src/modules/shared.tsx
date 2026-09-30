import type { ThreeEvent } from '@react-three/fiber'
import type { ElementRenderProps } from '@/engine/types'

export const SELECTION_COLOR = '#2563eb'

let dragEndedAt = 0

/** Call when a drag finishes, so the click fired on release isn't treated as "click on empty space". */
export function markDragEnd() {
  dragEndedAt = performance.now()
}

export function justDragged() {
  return performance.now() - dragEndedAt < 250
}

/**
 * Material props for elements drawn as translucent context (levels above the active one).
 * Pair with `key={materialKey(ghost)}`: three.js won't rebuild a material whose
 * `transparent` flag flips at runtime, so the material must remount instead.
 */
export function materialKey(ghost: boolean | undefined) {
  return ghost ? 'ghost' : 'solid'
}

export function ghostMaterial(ghost: boolean | undefined, opacity = 1) {
  if (ghost) return { transparent: true, opacity: 0.12, depthWrite: false }
  return opacity < 1 ? { transparent: true, opacity } : {}
}

/** Click handler that selects the element; ghosts let the click pass through to what is behind. */
export function elementClick(
  id: string,
  onSelect: ElementRenderProps['onSelect'],
  ghost?: boolean,
) {
  return (e: ThreeEvent<MouseEvent>) => {
    if (ghost) return
    e.stopPropagation()
    onSelect(id, [e.point.x, e.point.y, e.point.z], e.nativeEvent)
  }
}
