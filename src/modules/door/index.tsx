import { memo, type ReactNode } from 'react'
import { Outlines } from '@react-three/drei'
import type { ElementModule, ElementRenderProps, ToolPointerEvent } from '@/engine/types'
import { compactLines, lineFromCatalog } from '@/engine/quantify'
import { IDENTITY_TRANSFORM } from '@/types'
import type { ElementRecord, Vec2 } from '@/types'
import { getWallProps, projectOntoWall, wallYaw, wallLength } from '@/geometry/wall'
import { useEditorStore } from '@/store/editorStore'
import { useElementBaseY } from '@/hooks/useElementBaseY'
import { defaultPlacement } from '@/utils/levels'
import { elementClick, ghostMaterial, materialKey, SELECTION_COLOR } from '@/modules/shared'

export interface OpeningProps {
  width: number
  height: number
  sill: number
  offset: number
  color: string
  model: string
}

export function getOpeningProps(el: ElementRecord): OpeningProps {
  const isWindow = el.type === 'window'
  return {
    width: Number(el.props.width ?? (isWindow ? 1.2 : 0.8)),
    height: Number(el.props.height ?? (isWindow ? 1 : 2.1)),
    sill: isWindow ? Number(el.props.sill ?? 1) : 0,
    offset: Number(el.props.offset ?? 0.5),
    color: String(el.props.color ?? (isWindow ? '#93c5fd' : '#78716c')),
    model: String(el.props.model ?? (isWindow ? 'correr' : 'madeira')),
  }
}

/** Snap step along the wall when placing openings (m) */
const OPENING_STEP = 0.05

function placeOpeningOnWall(
  type: 'door' | 'window',
  wall: ElementRecord,
  clickPoint: Vec2,
) {
  const store = useEditorStore.getState()
  const mod = type === 'door' ? doorModule : windowModule
  const defaults = mod.defaultProps as { width: number; height: number }
  const w = getWallProps(wall)
  const length = wallLength(w.start, w.end)
  if (length < defaults.width + 0.1) {
    store.notify('Parede curta demais para essa abertura')
    return
  }

  const proj = projectOntoWall(clickPoint, w.start, w.end)
  const halfW = defaults.width / 2
  const along = Math.round((proj.t * length) / OPENING_STEP) * OPENING_STEP
  const center = Math.max(halfW + 0.05, Math.min(length - halfW - 0.05, along))

  const overlaps = store.elements.some((e) => {
    if (e.relations.hostId !== wall.id) return false
    const op = getOpeningProps(e)
    const c = op.offset * length
    return Math.abs(c - center) < op.width / 2 + halfW
  })
  if (overlaps) {
    store.notify('Já existe uma abertura nesse trecho da parede')
    return
  }

  const count = store.elements.filter((e) => e.type === type).length + 1
  store.addElement(
    mod.create({
      name: mod.defaultName(count),
      props: { offset: center / length },
      relations: { hostId: wall.id },
      placement: { ...wall.placement },
    }),
  )
}

function Part({
  position,
  size,
  color,
  selected,
  ghost,
  opacity = 1,
  metalness = 0.05,
}: {
  position: [number, number, number]
  size: [number, number, number]
  color: string
  selected: boolean
  ghost?: boolean
  opacity?: number
  metalness?: number
}) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial
        key={materialKey(ghost)}
        color={color}
        roughness={0.55}
        metalness={metalness}
        {...ghostMaterial(ghost, opacity)}
      />
      {selected && <Outlines thickness={2} color={SELECTION_COLOR} />}
    </mesh>
  )
}

function OpeningMesh({
  element,
  selected,
  ghost,
  onSelect,
  kind,
}: ElementRenderProps & { kind: 'door' | 'window' }) {
  const host = useEditorStore((s) => s.elements.find((e) => e.id === element.relations.hostId))
  const hostBaseY = useElementBaseY(host ?? element)
  if (!host) return null

  const w = getWallProps(host)
  const op = getOpeningProps(element)
  const x = w.start[0] + (w.end[0] - w.start[0]) * op.offset
  const z = w.start[1] + (w.end[1] - w.start[1]) * op.offset
  const yaw = wallYaw(w.start, w.end)
  const y = hostBaseY + op.sill + op.height / 2
  const depth = w.thickness + 0.02
  const f = 0.05 // frame profile
  const common = { selected, ghost }

  let parts: ReactNode
  if (kind === 'door') {
    const frame = '#e7e5e4'
    parts = (
      <>
        <Part {...common} position={[0, 0, -op.width / 2 + f / 2]} size={[depth, op.height, f]} color={frame} />
        <Part {...common} position={[0, 0, op.width / 2 - f / 2]} size={[depth, op.height, f]} color={frame} />
        <Part {...common} position={[0, op.height / 2 - f / 2, 0]} size={[depth, f, op.width]} color={frame} />
        <Part
          {...common}
          position={[0, -f / 2, 0]}
          size={[0.04, op.height - f, op.width - 2 * f]}
          color={op.color}
        />
        <Part
          {...common}
          position={[0, 0, op.width / 2 - f - 0.1]}
          size={[0.1, 0.03, 0.12]}
          color="#a8a29e"
          metalness={0.8}
        />
      </>
    )
  } else {
    const frame = '#f1f5f9'
    parts = (
      <>
        <Part {...common} position={[0, 0, -op.width / 2 + f / 2]} size={[0.08, op.height, f]} color={frame} metalness={0.4} />
        <Part {...common} position={[0, 0, op.width / 2 - f / 2]} size={[0.08, op.height, f]} color={frame} metalness={0.4} />
        <Part {...common} position={[0, op.height / 2 - f / 2, 0]} size={[0.08, f, op.width]} color={frame} metalness={0.4} />
        <Part {...common} position={[0, -op.height / 2 + f / 2, 0]} size={[0.08, f, op.width]} color={frame} metalness={0.4} />
        {op.model === 'correr' && (
          <Part {...common} position={[0, 0, 0]} size={[0.08, op.height - 2 * f, 0.04]} color={frame} metalness={0.4} />
        )}
        {op.model === 'maxim_ar' && (
          <Part {...common} position={[0, 0, 0]} size={[0.08, 0.04, op.width - 2 * f]} color={frame} metalness={0.4} />
        )}
        <Part
          {...common}
          position={[0, 0, 0]}
          size={[0.02, op.height - 2 * f, op.width - 2 * f]}
          color={op.color}
          opacity={0.4}
          metalness={0.3}
        />
        <Part
          {...common}
          position={[0, -op.height / 2 - 0.015, 0]}
          size={[w.thickness + 0.06, 0.03, op.width + 0.06]}
          color="#d6d3d1"
        />
      </>
    )
  }

  return (
    <group
      position={[x, y, z]}
      rotation={[0, yaw, 0]}
      onClick={elementClick(element.id, onSelect, ghost)}
      userData={{ elementId: element.id }}
    >
      {parts}
    </group>
  )
}

const DoorRender = memo(function DoorRender(props: ElementRenderProps) {
  return <OpeningMesh {...props} kind="door" />
})

const WindowRender = memo(function WindowRender(props: ElementRenderProps) {
  return <OpeningMesh {...props} kind="window" />
})

function findWallAtPoint(point: Vec2, elements: ElementRecord[], levelId: string | null): ElementRecord | null {
  let best: ElementRecord | null = null
  let bestDist = 0.4
  for (const el of elements) {
    if (el.type !== 'wall' || el.placement.levelId !== levelId) continue
    const w = getWallProps(el)
    const proj = projectOntoWall(point, w.start, w.end)
    if (proj.dist < bestDist) {
      bestDist = proj.dist
      best = el
    }
  }
  return best
}

function openingTool(type: 'door' | 'window') {
  return (event: ToolPointerEvent) => {
    const store = useEditorStore.getState()
    let wall: ElementRecord | null = null
    if (event.elementId) {
      const el = store.elements.find((e) => e.id === event.elementId)
      if (el?.type === 'wall') wall = el
    }
    // Use the raw click point (not the grid) so the opening lands where the user clicked.
    const clickPoint: Vec2 = [event.point[0], event.point[2]]
    if (!wall) wall = findWallAtPoint(clickPoint, store.elements, store.activeLevelId)
    if (!wall) {
      store.notify('Clique sobre uma parede')
      return
    }
    placeOpeningOnWall(type, wall, clickPoint)
  }
}

export const doorModule: ElementModule = {
  type: 'door',
  label: 'Porta',
  package: 'arquitetura',
  defaultProps: {
    width: 0.8,
    height: 2.1,
    sill: 0,
    offset: 0.5,
    color: '#a16207',
    model: 'madeira',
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
    const op = getOpeningProps(el)
    return compactLines([
      op.model === 'aluminio'
        ? lineFromCatalog(ctx.catalog, '07.001.010', op.width * op.height, 'porta', el.id, el.type)
        : lineFromCatalog(ctx.catalog, '07.001.001', 1, 'porta', el.id, el.type),
    ])
  },
  propertiesSchema: [
    {
      key: 'model',
      label: 'Modelo',
      type: 'select',
      options: [
        { value: 'madeira', label: 'Madeira interna (un)' },
        { value: 'aluminio', label: 'Alumínio de abrir (m²)' },
      ],
    },
    { key: 'width', label: 'Largura', type: 'number', unit: 'm', min: 0.6, max: 2.4, step: 0.05 },
    { key: 'height', label: 'Altura', type: 'number', unit: 'm', min: 1.8, max: 2.6, step: 0.05 },
    { key: 'color', label: 'Cor', type: 'color' },
  ],
  tools: [
    {
      id: 'door.place',
      label: 'Porta',
      icon: 'door',
      elementType: 'door',
      onPointerDown: openingTool('door'),
    },
  ],
  Render: DoorRender,
}

export const windowModule: ElementModule = {
  type: 'window',
  label: 'Janela',
  package: 'arquitetura',
  defaultProps: {
    width: 1.2,
    height: 1.0,
    sill: 1.1,
    offset: 0.5,
    color: '#93c5fd',
    model: 'correr',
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
    const op = getOpeningProps(el)
    const code = op.model === 'maxim_ar' ? '07.010.010' : '07.010.001'
    return compactLines([
      lineFromCatalog(ctx.catalog, code, op.width * op.height, 'janela', el.id, el.type),
    ])
  },
  propertiesSchema: [
    {
      key: 'model',
      label: 'Modelo',
      type: 'select',
      options: [
        { value: 'correr', label: 'Alumínio de correr' },
        { value: 'maxim_ar', label: 'Alumínio maxim-ar' },
      ],
    },
    { key: 'width', label: 'Largura', type: 'number', unit: 'm', min: 0.4, max: 4, step: 0.05 },
    { key: 'height', label: 'Altura', type: 'number', unit: 'm', min: 0.4, max: 2.2, step: 0.05 },
    { key: 'sill', label: 'Peitoril', type: 'number', unit: 'm', min: 0.2, max: 1.8, step: 0.05 },
    { key: 'color', label: 'Cor do vidro', type: 'color' },
  ],
  tools: [
    {
      id: 'window.place',
      label: 'Janela',
      icon: 'window',
      elementType: 'window',
      onPointerDown: openingTool('window'),
    },
  ],
  Render: WindowRender,
}
