import { useEffect, useRef } from 'react'
import { useThree, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'

/** Right-click rotate · Middle-drag pan · Scroll zoom · Shift+left pan · Left free for tools */
export function EditorCameraControls() {
  const controlsRef = useRef<OrbitControlsImpl>(null)
  const { gl } = useThree()
  const shiftRef = useRef(false)

  useEffect(() => {
    const el = gl.domElement
    const onContextMenu = (e: Event) => e.preventDefault()

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Shift') {
        shiftRef.current = true
        const c = controlsRef.current
        if (c) {
          c.mouseButtons.LEFT = THREE.MOUSE.PAN
        }
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') {
        shiftRef.current = false
        const c = controlsRef.current
        if (c) {
          c.mouseButtons.LEFT = -1 as THREE.MOUSE
        }
      }
    }

    el.addEventListener('contextmenu', onContextMenu)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      el.removeEventListener('contextmenu', onContextMenu)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [gl])

  useFrame(() => {
    controlsRef.current?.update()
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.1}
      zoomToCursor
      rotateSpeed={0.55}
      zoomSpeed={0.9}
      panSpeed={0.8}
      screenSpacePanning
      mouseButtons={{
        LEFT: -1 as THREE.MOUSE,
        MIDDLE: THREE.MOUSE.PAN,
        RIGHT: THREE.MOUSE.ROTATE,
      }}
      minPolarAngle={0}
      maxPolarAngle={Math.PI / 2.05}
      minDistance={2}
      maxDistance={150}
      target={[0, 0.5, 0]}
    />
  )
}
