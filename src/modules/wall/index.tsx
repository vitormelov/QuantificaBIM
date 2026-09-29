import { memo } from 'react'
import { Outlines } from '@react-three/drei'
import type { ElementModule } from '@/engine/types'
import { lineFromCatalog } from '@/engine/quantify'
import { IDENTITY_TRANSFORM } from '@/types'
import type { ElementRecord, Vec2 } from '@/types'
import {
  getWallProps,
  wallCenter,
  wallLength,
  wallYaw,
} from '@/geometry/wall'
import { useEditorStore } from '@/store/editorStore'
import { pointsEqual, distance2 } from '@/geometry/polygon'
import { acceptDrawClick } from '@/utils/drawGuard'
import { useElementBaseY } from '@/hooks/useElementBaseY'
import { defaultPlacement } from '@/utils/levels'

function WallMesh({
  element,
  selected,
  onSelect,
}: {
  element: ElementRecord
  selected: boolean
  onSelect: (id: string, point?: [number, number, number], nativeEvent?: Event) => void
}) {
  const baseY = useElementBaseY(element)
  const { start, end, height, thickness, color } = getWallProps(element)
  const length = wallLength(start, end)
  if (length < 0.01) return null

  const center = wallCenter(start, end)
  const yaw = wallYaw(start, end)

  return (
    <mesh
      position={[center[0], baseY + height / 2, center[2]]}
      rotation={[0, yaw, 0]}
      onClick={(e) => {
        e.stopPropagation()
        onSelect(element.id, [e.point.x, e.point.y, e.point.z], e.nativeEvent)
      }}
      userData={{ elementId: element.id }}
    >
      <boxGeometry args={[thickness, height, length]} />
      <meshStandardMaterial color={color} roughness={0.9} metalness={0} />
      {selected && <Outlines thickness={2.5} color="#2563eb" />}
    </mesh>
  )
}

const WallRender = memo(WallMesh)

export const wallModule: ElementModule = {
  type: 'wall',
  label: 'Parede',
  defaultProps: {
    height: 2.8,
    thickness: 0.15,
    material: 'bloco_ceramico',
    color: '#d6d3d1',
    finish: 'reboco',
    start: [0, 0],
    end: [1, 0],
  },
  defaultName: (i) => `Parede ${i}`,
  create: ({ props, name, relations, placement }) => {
    const start = (props?.start as Vec2) ?? [0, 0]
    const end = (props?.end as Vec2) ?? [1, 0]
    const center = wallCenter(start, end)
    return {
      type: 'wall',
      name: name ?? 'Parede',
      transform: {
        ...IDENTITY_TRANSFORM,
        position: center,
        rotation: [0, wallYaw(start, end), 0],
      },
      props: {
        ...wallModule.defaultProps,
        ...props,
        start,
        end,
      },
      relations: relations ?? {},
      placement: placement ?? defaultPlacement(''),
    }
  },
  geometry: (el) => {
    const w = getWallProps(el)
    return {
      start: [w.start[0], 0, w.start[1]],
      end: [w.end[0], 0, w.end[1]],
      height: w.height,
      thickness: w.thickness,
    }
  },
  quantify: (el, ctx) => {
    const w = getWallProps(el)
    const length = wallLength(w.start, w.end)
    const openings = ctx.getByHost(el.id)
    let openingArea = 0
    for (const op of openings) {
      const ow = Number(op.props.width ?? 0.8)
      const oh = Number(op.props.height ?? 2.1)
      openingArea += ow * oh
    }
    const grossArea = length * w.height
    const netArea = Math.max(0, grossArea - openingArea)
    const bothFaces = netArea * 2
    const volume = netArea * w.thickness
    // Blocos ~12.5/m² for 9x19x19 with joints
    const blocks = netArea * 12.5
    const mortarM3 = volume * 0.18

    const items = [
      lineFromCatalog(ctx.catalog, '04.010.001', netArea, 'parede', el.id, el.type),
      lineFromCatalog(ctx.catalog, '04.020.001', bothFaces, 'parede', el.id, el.type),
      lineFromCatalog(ctx.catalog, '04.020.010', bothFaces, 'parede', el.id, el.type),
      lineFromCatalog(ctx.catalog, '09.002.001', bothFaces, 'parede', el.id, el.type),
      lineFromCatalog(ctx.catalog, '09.001.001', bothFaces, 'parede', el.id, el.type),
      lineFromCatalog(ctx.catalog, '04.030.001', mortarM3, 'parede', el.id, el.type),
    ]

    // Extra synthetic quantity for blocks as informational line using alvenaria already;
    // expose block count via a zero-price style by reusing alvenaria (already m²).
    void blocks

    return items.filter(Boolean) as NonNullable<(typeof items)[number]>[]
  },
  propertiesSchema: [
    { key: 'height', label: 'Altura', type: 'number', unit: 'm', min: 2, max: 6, step: 0.05 },
    { key: 'thickness', label: 'Espessura', type: 'number', unit: 'm', min: 0.09, max: 0.4, step: 0.01 },
    { key: 'color', label: 'Cor', type: 'color' },
    {
      key: 'material',
      label: 'Material',
      type: 'select',
      options: [
        { value: 'bloco_ceramico', label: 'Bloco cerâmico' },
        { value: 'bloco_concreto', label: 'Bloco de concreto' },
        { value: 'tijolo', label: 'Tijolo maciço' },
      ],
    },
    {
      key: 'finish',
      label: 'Acabamento',
      type: 'select',
      options: [
        { value: 'reboco', label: 'Reboco' },
        { value: 'gesso', label: 'Gesso' },
        { value: 'aparente', label: 'Aparente' },
      ],
    },
  ],
  tools: [
    {
      id: 'wall.draw',
      label: 'Parede',
      icon: 'wall',
      elementType: 'wall',
      onPointerDown: (event) => {
        if (!acceptDrawClick(event.snapped)) return

        const store = useEditorStore.getState()
        const pt = event.snapped
        const verts = store.draftVertices

        if (verts.length === 0) {
          store.setDraftVertices([pt])
          return
        }

        const start = verts[0]
        // Same snap or too short: ignore (avoids ghost second point)
        if (pointsEqual(start, pt, 0.15)) return
        if (distance2(start, pt) < 0.25) return

        const count = store.elements.filter((e) => e.type === 'wall').length + 1
        store.addElement(
          wallModule.create({
            name: wallModule.defaultName(count),
            props: { start, end: pt },
          }),
        )
        store.setDraftVertices([])
        store.setActiveTool('select')
      },
    },
  ],
  Render: WallRender,
}
