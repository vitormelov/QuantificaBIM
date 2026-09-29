import { memo } from 'react'
import { Outlines } from '@react-three/drei'
import type { ElementModule } from '@/engine/types'
import { lineFromCatalog } from '@/engine/quantify'
import { IDENTITY_TRANSFORM } from '@/types'
import type { ElementRecord, Vec2 } from '@/types'
import { getFloorProps } from '@/modules/floor'
import { polygonArea } from '@/geometry/polygon'
import { useEditorStore } from '@/store/editorStore'
import { createHorizontalShape } from '@/geometry/shape'
import { useElementBaseY } from '@/hooks/useElementBaseY'
import { defaultPlacement } from '@/utils/levels'
import * as THREE from 'three'

export interface CeilingProps {
  vertices: Vec2[]
  height: number
  thickness: number
  color: string
}

export function getCeilingProps(el: ElementRecord): CeilingProps {
  return {
    vertices: (el.props.vertices as Vec2[]) ?? [],
    height: Number(el.props.height ?? 2.7),
    thickness: Number(el.props.thickness ?? 0.02),
    color: String(el.props.color ?? '#f5f5f4'),
  }
}

function CeilingMesh({
  element,
  selected,
  onSelect,
}: {
  element: ElementRecord
  selected: boolean
  onSelect: (id: string, point?: [number, number, number], nativeEvent?: Event) => void
}) {
  const baseY = useElementBaseY(element)
  const { vertices, height, thickness, color } = getCeilingProps(element)
  if (vertices.length < 3) return null

  const shape = createHorizontalShape(vertices)

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, baseY + height, 0]}
      onClick={(e) => {
        e.stopPropagation()
        onSelect(element.id, [e.point.x, e.point.y, e.point.z], e.nativeEvent)
      }}
      userData={{ elementId: element.id }}
    >
      <extrudeGeometry args={[shape, { depth: thickness, bevelEnabled: false }]} />
      <meshStandardMaterial color={color} roughness={0.95} metalness={0} side={THREE.DoubleSide} />
      {selected && <Outlines thickness={2.5} color="#2563eb" />}
    </mesh>
  )
}

const CeilingRender = memo(CeilingMesh)

export const ceilingModule: ElementModule = {
  type: 'ceiling',
  label: 'Forro',
  defaultProps: {
    vertices: [],
    height: 2.7,
    thickness: 0.02,
    color: '#f5f5f4',
  },
  defaultName: (i) => `Forro ${i}`,
  create: ({ props, name, relations, placement }) => ({
    type: 'ceiling',
    name: name ?? 'Forro',
    transform: { ...IDENTITY_TRANSFORM },
    props: { ...ceilingModule.defaultProps, ...props },
    relations: relations ?? {},
    placement: placement ?? defaultPlacement(''),
  }),
  geometry: (el) => {
    const c = getCeilingProps(el)
    return { vertices: c.vertices, height: c.height, thickness: c.thickness }
  },
  quantify: (el, ctx) => {
    const { vertices } = getCeilingProps(el)
    const area = polygonArea(vertices)
    const items = [
      lineFromCatalog(ctx.catalog, '08.010.001', area, 'forro', el.id, el.type),
    ]
    return items.filter(Boolean) as NonNullable<(typeof items)[number]>[]
  },
  propertiesSchema: [
    { key: 'height', label: 'Altura acima do pavimento', type: 'number', unit: 'm', min: 2.2, max: 5, step: 0.05 },
    { key: 'thickness', label: 'Espessura', type: 'number', unit: 'm', min: 0.01, max: 0.1, step: 0.005 },
    { key: 'color', label: 'Cor', type: 'color' },
  ],
  tools: [
    {
      id: 'ceiling.create',
      label: 'Forro',
      icon: 'ceiling',
      elementType: 'ceiling',
      onActivate: () => {
        // handled by UI button when floor selected; tool still selectable
      },
      onPointerDown: () => {
        const store = useEditorStore.getState()
        const selected = store.elements.find(
          (e) => store.selectedIds.includes(e.id) && e.type === 'floor',
        )
        if (!selected) return
        createCeilingFromFloor(selected)
      },
    },
  ],
  Render: CeilingRender,
}

export function createCeilingFromFloor(floor: ElementRecord) {
  const store = useEditorStore.getState()
  const { vertices } = getFloorProps(floor)
  if (vertices.length < 3) return

  const existing = store.elements.find(
    (e) => e.type === 'ceiling' && e.relations.roomId === floor.id,
  )
  if (existing) {
    store.selectOne(existing.id)
    return
  }

  const count = store.elements.filter((e) => e.type === 'ceiling').length + 1
  store.addElement(
    ceilingModule.create({
      name: ceilingModule.defaultName(count),
      props: { vertices: structuredClone(vertices), height: 2.7 },
      relations: { roomId: floor.id, parentId: floor.id },
      placement: { ...floor.placement },
    }),
  )
  store.setActiveTool('select')
}
