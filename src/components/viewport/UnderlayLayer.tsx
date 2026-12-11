import { useEffect, useState } from 'react'
import * as THREE from 'three'
import { Line } from '@react-three/drei'
import { useEditorStore } from '@/store/editorStore'
import { loadUnderlayImage } from '@/services/underlayImages'
import { useUnderlayTool } from '@/modules/underlay/tools'
import type { Underlay } from '@/types'

const loader = new THREE.TextureLoader()

function UnderlayPlane({ u, y, selected }: { u: Underlay; y: number; selected: boolean }) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null)
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    let alive = true
    let tex: THREE.Texture | null = null
    loadUnderlayImage(u.imageKey).then((url) => {
      if (!alive) return
      if (!url) return setMissing(true)
      loader.load(url, (t) => {
        if (!alive) return t.dispose()
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = 8
        tex = t
        setTexture(t)
      })
    })
    return () => {
      alive = false
      tex?.dispose()
    }
  }, [u.imageKey])

  const w = u.pixelWidth * u.metersPerPixel
  const h = u.pixelHeight * u.metersPerPixel
  const corners: [number, number, number][] = [
    [-w / 2, 0.002, -h / 2],
    [w / 2, 0.002, -h / 2],
    [w / 2, 0.002, h / 2],
    [-w / 2, 0.002, h / 2],
    [-w / 2, 0.002, -h / 2],
  ]
  return (
    <group position={[u.position[0], y, u.position[1]]} rotation={[0, THREE.MathUtils.degToRad(u.rotation), 0]}>
      {/* Click-through: drawing on top of the base hits the level plane, not the picture. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null} renderOrder={-1}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial
          map={texture}
          color={texture ? '#ffffff' : missing ? '#fde2e2' : '#f1f1f1'}
          transparent
          opacity={u.opacity}
          depthWrite={false}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {selected && <Line points={corners} color="#2563eb" lineWidth={2} depthTest={false} renderOrder={5} />}
    </group>
  )
}

/** Bases (PDF/imagens) laid on their level. In planta only the active level's are shown. */
export function UnderlayLayer() {
  const underlays = useEditorStore((s) => s.underlays)
  const levels = useEditorStore((s) => s.levels)
  const activeLevelId = useEditorStore((s) => s.activeLevelId)
  const plan = useEditorStore((s) => s.viewMode === 'planta')
  const selectedId = useEditorStore((s) => s.selectedUnderlayId)
  const first = useUnderlayTool((s) => s.first)
  const activeY = levels.find((l) => l.id === activeLevelId)?.elevation ?? 0

  return (
    <group>
      {underlays.map((u) => {
        if (!u.visible) return null
        if (plan && u.levelId !== activeLevelId) return null
        const y = levels.find((l) => l.id === u.levelId)?.elevation ?? 0
        return <UnderlayPlane key={u.id} u={u} y={y} selected={u.id === selectedId} />
      })}
      {first && (
        <mesh position={[first[0], activeY + 0.02, first[1]]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null} renderOrder={6}>
          <ringGeometry args={[0.06, 0.1, 24]} />
          <meshBasicMaterial color="#f97316" depthTest={false} />
        </mesh>
      )}
    </group>
  )
}
