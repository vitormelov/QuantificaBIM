import { memo } from 'react'
import { Outlines } from '@react-three/drei'
import type { ElementModule } from '@/engine/types'
import { lineFromCatalog } from '@/engine/quantify'
import { IDENTITY_TRANSFORM } from '@/types'
import type { ElementRecord, Vec2 } from '@/types'
import {
  getWallProps,
  projectOntoWall,
  wallNormal,
  wallYaw,
  wallLength,
} from '@/geometry/wall'
import { useEditorStore } from '@/store/editorStore'
import { useElementBaseY } from '@/hooks/useElementBaseY'
import { defaultPlacement } from '@/utils/levels'

export interface OpeningProps {
  width: number
  height: number
  sill: number
  offset: number
  color: string
}

export function getOpeningProps(el: ElementRecord): OpeningProps {
  return {
    width: Number(el.props.width ?? 0.8),
    height: Number(el.props.height ?? 2.1),
    sill: Number(el.props.sill ?? 0),
    offset: Number(el.props.offset ?? 0.5),
    color: String(el.props.color ?? '#78716c'),
  }
}

function placeOpeningOnWall(
  type: 'door' | 'window',
  wall: ElementRecord,
  clickPoint: Vec2,
  defaults: { width: number; height: number; sill: number },
) {
  const store = useEditorStore.getState()
  const w = getWallProps(wall)
  const length = wallLength(w.start, w.end)
  if (length < 0.3) return

  const proj = projectOntoWall(clickPoint, w.start, w.end)
  const halfW = defaults.width / 2
  const minT = halfW / length
  const maxT = 1 - halfW / length
  const t = Math.max(minT, Math.min(maxT, proj.t))

  const count = store.elements.filter((e) => e.type === type).length + 1
  const name = type === 'door' ? `Porta ${count}` : `Janela ${count}`
  const mod = type === 'door' ? doorModule : windowModule

  store.addElement(
    mod.create({
      name,
      props: {
        ...defaults,
        offset: t,
        color: type === 'door' ? '#78716c' : '#93c5fd',
      },
      relations: { hostId: wall.id },
      placement: { ...wall.placement },
    }),
  )
  store.setActiveTool('select')
}

function OpeningMesh({
  element,
  selected,
  onSelect,
  kind,
}: {
  element: ElementRecord
  selected: boolean
  onSelect: (id: string, point?: [number, number, number], nativeEvent?: Event) => void
  kind: 'door' | 'window'
}) {
  const storeElements = useEditorStore((s) => s.elements)
  const host = storeElements.find((e) => e.id === element.relations.hostId)
  const hostBaseY = useElementBaseY(host ?? element)
  if (!host) return null

  const w = getWallProps(host)
  const op = getOpeningProps(element)
  const t = op.offset
  const x = w.start[0] + (w.end[0] - w.start[0]) * t
  const z = w.start[1] + (w.end[1] - w.start[1]) * t
  const yaw = wallYaw(w.start, w.end)
  const n = wallNormal(w.start, w.end)
  const push = w.thickness / 2 + 0.01

  const y =
    kind === 'door'
      ? hostBaseY + op.height / 2
      : hostBaseY + op.sill + op.height / 2

  return (
    <mesh
      position={[x + n[0] * push, y, z + n[1] * push]}
      rotation={[0, yaw, 0]}
      onClick={(e) => {
        e.stopPropagation()
        onSelect(element.id, [e.point.x, e.point.y, e.point.z], e.nativeEvent)
      }}
      userData={{ elementId: element.id }}
    >
      <boxGeometry args={[0.04, op.height, op.width]} />
      <meshStandardMaterial
        color={op.color}
        roughness={0.6}
        metalness={kind === 'window' ? 0.3 : 0.05}
        transparent={kind === 'window'}
        opacity={kind === 'window' ? 0.55 : 1}
      />
      {selected && <Outlines thickness={2} color="#2563eb" />}
      {kind === 'door' && (
        <mesh position={[0, -op.height / 2 + 0.02, 0]}>
          <boxGeometry args={[w.thickness + 0.02, 0.04, op.width]} />
          <meshStandardMaterial color="#57534e" />
        </mesh>
      )}
    </mesh>
  )
}

const DoorRender = memo(function DoorRender(props: {
  element: ElementRecord
  selected: boolean
  onSelect: (id: string) => void
}) {
  return <OpeningMesh {...props} kind="door" />
})

const WindowRender = memo(function WindowRender(props: {
  element: ElementRecord
  selected: boolean
  onSelect: (id: string) => void
}) {
  return <OpeningMesh {...props} kind="window" />
})

function findWallAtPoint(point: Vec2, elements: ElementRecord[]): ElementRecord | null {
  let best: ElementRecord | null = null
  let bestDist = 0.4
  for (const el of elements) {
    if (el.type !== 'wall') continue
    const w = getWallProps(el)
    const proj = projectOntoWall(point, w.start, w.end)
    if (proj.dist < bestDist) {
      bestDist = proj.dist
      best = el
    }
  }
  return best
}

export const doorModule: ElementModule = {
  type: 'door',
  label: 'Porta',
  defaultProps: {
    width: 0.8,
    height: 2.1,
    sill: 0,
    offset: 0.5,
    color: '#78716c',
  },
  defaultName: (i) => `Porta ${i}`,
  create: ({ props, name, relations, placement }) => ({
    type: 'door',
    name: name ?? 'Porta',
    transform: { ...IDENTITY_TRANSFORM },
    props: { ...doorModule.defaultProps, ...props },
    relations: relations ?? {},
    placement: placement ?? defaultPlacement(''),
  }),
  geometry: (el) => {
    const op = getOpeningProps(el)
    return { height: op.height, thickness: op.width }
  },
  quantify: (el, ctx) => {
    const items = [
      lineFromCatalog(ctx.catalog, '07.001.001', 1, 'porta', el.id, el.type),
    ]
    return items.filter(Boolean) as NonNullable<(typeof items)[number]>[]
  },
  propertiesSchema: [
    { key: 'width', label: 'Largura', type: 'number', unit: 'm', min: 0.6, max: 1.2, step: 0.05 },
    { key: 'height', label: 'Altura', type: 'number', unit: 'm', min: 1.8, max: 2.4, step: 0.05 },
    { key: 'color', label: 'Cor', type: 'color' },
  ],
  tools: [
    {
      id: 'door.place',
      label: 'Porta',
      icon: 'door',
      elementType: 'door',
      onPointerDown: (event) => {
        const store = useEditorStore.getState()
        let wall: ElementRecord | null = null
        if (event.elementId) {
          const el = store.elements.find((e) => e.id === event.elementId)
          if (el?.type === 'wall') wall = el
        }
        if (!wall) wall = findWallAtPoint(event.snapped, store.elements)
        if (!wall) return
        placeOpeningOnWall('door', wall, event.snapped, {
          width: 0.8,
          height: 2.1,
          sill: 0,
        })
      },
    },
  ],
  Render: DoorRender,
}

export const windowModule: ElementModule = {
  type: 'window',
  label: 'Janela',
  defaultProps: {
    width: 1.2,
    height: 1.0,
    sill: 1.0,
    offset: 0.5,
    color: '#93c5fd',
  },
  defaultName: (i) => `Janela ${i}`,
  create: ({ props, name, relations, placement }) => ({
    type: 'window',
    name: name ?? 'Janela',
    transform: { ...IDENTITY_TRANSFORM },
    props: { ...windowModule.defaultProps, ...props },
    relations: relations ?? {},
    placement: placement ?? defaultPlacement(''),
  }),
  geometry: (el) => {
    const op = getOpeningProps(el)
    return { height: op.height, thickness: op.width }
  },
  quantify: (el, ctx) => {
    const items = [
      lineFromCatalog(ctx.catalog, '07.010.001', 1, 'janela', el.id, el.type),
    ]
    return items.filter(Boolean) as NonNullable<(typeof items)[number]>[]
  },
  propertiesSchema: [
    { key: 'width', label: 'Largura', type: 'number', unit: 'm', min: 0.6, max: 2.4, step: 0.05 },
    { key: 'height', label: 'Altura', type: 'number', unit: 'm', min: 0.6, max: 1.8, step: 0.05 },
    { key: 'sill', label: 'Peitoril', type: 'number', unit: 'm', min: 0.4, max: 1.5, step: 0.05 },
    { key: 'color', label: 'Cor', type: 'color' },
  ],
  tools: [
    {
      id: 'window.place',
      label: 'Janela',
      icon: 'window',
      elementType: 'window',
      onPointerDown: (event) => {
        const store = useEditorStore.getState()
        let wall: ElementRecord | null = null
        if (event.elementId) {
          const el = store.elements.find((e) => e.id === event.elementId)
          if (el?.type === 'wall') wall = el
        }
        if (!wall) wall = findWallAtPoint(event.snapped, store.elements)
        if (!wall) return
        placeOpeningOnWall('window', wall, event.snapped, {
          width: 1.2,
          height: 1.0,
          sill: 1.0,
        })
      },
    },
  ],
  Render: WindowRender,
}
