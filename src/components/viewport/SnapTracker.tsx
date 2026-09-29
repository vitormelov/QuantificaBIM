import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { snapWorldToGrid } from '@/engine/snap'
import { useEditorStore } from '@/store/editorStore'

const SNAP_TOOLS = new Set([
  'floor.draw',
  'wall.draw',
  'measure',
  'door.place',
  'window.place',
])

const hit = new THREE.Vector3()

/** Tracks cursor → grid snap on the active level plane. */
export function SnapTracker() {
  const { camera, pointer, raycaster } = useThree()
  const lastKey = useRef('')

  useFrame(() => {
    const store = useEditorStore.getState()
    if (!SNAP_TOOLS.has(store.activeToolId)) {
      if (store.snapCursor !== null) store.setSnapCursor(null)
      lastKey.current = ''
      return
    }

    const level =
      store.levels.find((l) => l.id === store.activeLevelId) ?? store.levels[0]
    const y = level?.elevation ?? 0
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y)

    raycaster.setFromCamera(pointer, camera)
    if (!raycaster.ray.intersectPlane(plane, hit)) {
      store.setSnapCursor(null)
      lastKey.current = ''
      return
    }

    const snapped = snapWorldToGrid([hit.x, hit.y, hit.z], store.cameraDistance)
    const key = `${snapped[0]},${snapped[1]},${y}`
    if (key === lastKey.current) return
    lastKey.current = key
    store.setSnapCursor(snapped)
  })

  return null
}
