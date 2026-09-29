import { memo } from 'react'
import { Outlines } from '@react-three/drei'
import type { ElementModule } from '@/engine/types'
import { lineFromCatalog } from '@/engine/quantify'
import { IDENTITY_TRANSFORM } from '@/types'
import {
  centroid2,
  isSelfIntersecting,
  polygonArea,
  polygonPerimeter,
  pointsEqual,
} from '@/geometry/polygon'
import type { ElementRecord, Vec2 } from '@/types'
import { useEditorStore } from '@/store/editorStore'
import { acceptDrawClick } from '@/utils/drawGuard'
import { createHorizontalShape } from '@/geometry/shape'
import { useElementBaseY } from '@/hooks/useElementBaseY'
import { defaultPlacement } from '@/utils/levels'

export interface FloorProps {
  vertices: Vec2[]
  thickness: number
  color: string
  finish: string
}

export function getFloorProps(el: ElementRecord): FloorProps {
  return {
    vertices: (el.props.vertices as Vec2[]) ?? [],
    thickness: Number(el.props.thickness ?? 0.1),
    color: String(el.props.color ?? '#a8a29e'),
    finish: String(el.props.finish ?? 'ceramica'),
  }
}

function FloorMesh({
  element,
  selected,
  onSelect,
}: {
  element: ElementRecord
  selected: boolean
  onSelect: (id: string, point?: [number, number, number], nativeEvent?: Event) => void
}) {
  const baseY = useElementBaseY(element)
  const { vertices, thickness, color } = getFloorProps(element)
  if (vertices.length < 3) return null

  const shape = createHorizontalShape(vertices)

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, baseY + 0.001, 0]}
      onClick={(e) => {
        e.stopPropagation()
        onSelect(element.id, [e.point.x, e.point.y, e.point.z], e.nativeEvent)
      }}
      userData={{ elementId: element.id }}
    >
      <extrudeGeometry
        args={[
          shape,
          {
            depth: thickness,
            bevelEnabled: false,
          },
        ]}
      />
      <meshStandardMaterial color={color} roughness={0.85} metalness={0} />
      {selected && <Outlines thickness={3} color="#2563eb" />}
    </mesh>
  )
}

const FloorRender = memo(FloorMesh)

export const floorModule: ElementModule = {
  type: 'floor',
  label: 'Piso',
  defaultProps: {
    vertices: [],
    thickness: 0.1,
    color: '#a8a29e',
    finish: 'ceramica',
  },
  defaultName: (i) => `Piso ${i}`,
  create: ({ props, name, relations, placement }) => {
    const vertices = (props?.vertices as Vec2[]) ?? []
    const c = centroid2(vertices)
    return {
      type: 'floor',
      name: name ?? 'Piso',
      transform: {
        ...IDENTITY_TRANSFORM,
        position: [0, 0, 0],
      },
      props: {
        ...floorModule.defaultProps,
        ...props,
        vertices,
        _centroid: c,
      },
      relations: relations ?? {},
      placement: placement ?? defaultPlacement(''),
    }
  },
  validate: (el) => {
    const { vertices } = getFloorProps(el)
    if (vertices.length < 3) return 'Piso precisa de pelo menos 3 vértices'
    if (isSelfIntersecting(vertices)) return 'Polígono com auto-interseção'
    return null
  },
  geometry: (el) => {
    const { vertices, thickness } = getFloorProps(el)
    return { vertices, thickness }
  },
  quantify: (el, ctx) => {
    const { vertices, thickness } = getFloorProps(el)
    const area = polygonArea(vertices)
    const perimeter = polygonPerimeter(vertices)
    const items = [
      lineFromCatalog(ctx.catalog, '08.001.001', area, 'piso', el.id, el.type),
      lineFromCatalog(ctx.catalog, '08.002.010', area, 'piso', el.id, el.type),
      lineFromCatalog(ctx.catalog, '08.020.001', perimeter, 'rodapé', el.id, el.type),
    ]
    if (thickness > 0) {
      // volume tracked via contrapiso area already; optional
    }
    return items.filter(Boolean) as NonNullable<(typeof items)[number]>[]
  },
  propertiesSchema: [
    { key: 'thickness', label: 'Espessura', type: 'number', unit: 'm', min: 0.05, max: 0.5, step: 0.01 },
    { key: 'color', label: 'Cor', type: 'color' },
    {
      key: 'finish',
      label: 'Acabamento',
      type: 'select',
      options: [
        { value: 'ceramica', label: 'Cerâmica' },
        { value: 'porcelanato', label: 'Porcelanato' },
        { value: 'cimento', label: 'Cimento queimado' },
      ],
    },
  ],
  tools: [
    {
      id: 'floor.draw',
      label: 'Piso',
      icon: 'floor',
      elementType: 'floor',
      onPointerDown: (event) => {
        if (!acceptDrawClick(event.snapped, 200)) return

        const store = useEditorStore.getState()
        const pt = event.snapped
        const verts = [...store.draftVertices]

        if (verts.length >= 3 && pointsEqual(pt, verts[0], 0.3)) {
          if (isSelfIntersecting(verts)) {
            console.warn('Polígono inválido')
            return
          }
          const count = store.elements.filter((e) => e.type === 'floor').length + 1
          store.addElement(
            floorModule.create({
              name: floorModule.defaultName(count),
              props: { vertices: verts },
            }),
          )
          store.setDraftVertices([])
          store.setActiveTool('select')
          return
        }

        if (verts.length > 0 && pointsEqual(pt, verts[verts.length - 1], 0.15)) return
        store.setDraftVertices([...verts, pt])
      },
    },
  ],
  Render: FloorRender,
}
