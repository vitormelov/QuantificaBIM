import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { useEditorStore } from '@/store/editorStore'
import type { ElementRecord, Level, Vec2 } from '@/types'

const DURATION = 0.5

interface Tween {
  fromPos: THREE.Vector3
  toPos: THREE.Vector3
  fromTarget: THREE.Vector3
  toTarget: THREE.Vector3
  t: number
}

/** Bounding sphere of everything drawn (falls back to a small area around the origin). */
function sceneBounds(elements: ElementRecord[], levels: Level[]) {
  const box = new THREE.Box3()
  const elevation = new Map(levels.map((l) => [l.id, l]))
  const add = (p: Vec2, levelId: string, height = 3) => {
    const base = elevation.get(levelId)?.elevation ?? 0
    box.expandByPoint(new THREE.Vector3(p[0], base, p[1]))
    box.expandByPoint(new THREE.Vector3(p[0], base + height, p[1]))
  }
  for (const el of elements) {
    if (el.type === 'wall' || el.type === 'beam') {
      const h = Number(el.props.height ?? 2.8)
      add(el.props.start as Vec2, el.placement.levelId, h)
      add(el.props.end as Vec2, el.placement.levelId, h)
    } else if (el.type === 'column' || el.type === 'footing') {
      add(el.props.position as Vec2, el.placement.levelId, Number(el.props.height ?? 1))
    } else if (el.type === 'floor' || el.type === 'ceiling' || el.type === 'slab' || el.type === 'site') {
      for (const v of (el.props.vertices as Vec2[]) ?? []) add(v, el.placement.levelId, 0.1)
    }
  }
  if (box.isEmpty()) {
    box.set(new THREE.Vector3(-6, 0, -6), new THREE.Vector3(6, 3, 6))
  }
  const sphere = box.getBoundingSphere(new THREE.Sphere())
  return { center: sphere.center, radius: Math.max(sphere.radius, 4) }
}

/** Animates the camera to the preset requested through the store (3D, planta, enquadrar). */
export function CameraRig() {
  const command = useEditorStore((s) => s.cameraCommand)
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null
  const tween = useRef<Tween | null>(null)

  useEffect(() => {
    if (!command || !controls) return
    const { elements, levels } = useEditorStore.getState()
    const { center, radius } = sceneBounds(elements, levels)
    const fov = THREE.MathUtils.degToRad(camera.fov)
    const distance = THREE.MathUtils.clamp((radius / Math.sin(fov / 2)) * 1.05, 6, 110)

    let dir: THREE.Vector3
    if (command.type === 'top') dir = new THREE.Vector3(0, 1, 0.0001)
    else if (command.type === 'iso') dir = new THREE.Vector3(1, 1.1, 1)
    else dir = camera.position.clone().sub(controls.target)
    dir.normalize()

    tween.current = {
      fromPos: camera.position.clone(),
      toPos: center.clone().addScaledVector(dir, distance),
      fromTarget: controls.target.clone(),
      toTarget: center.clone(),
      t: 0,
    }
    // Keyed on the nonce so clicking the same preset twice re-runs it.
  }, [command?.nonce, controls])

  useFrame((_, delta) => {
    const tw = tween.current
    if (!tw || !controls) return
    tw.t = Math.min(1, tw.t + delta / DURATION)
    const k = 1 - Math.pow(1 - tw.t, 3)
    camera.position.lerpVectors(tw.fromPos, tw.toPos, k)
    controls.target.lerpVectors(tw.fromTarget, tw.toTarget, k)
    controls.update()
    if (tw.t >= 1) tween.current = null
  })

  return null
}
