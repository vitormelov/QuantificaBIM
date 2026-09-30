import { memo } from 'react'
import { Outlines } from '@react-three/drei'
import type { ElementModule, ElementRenderProps } from '@/engine/types'
import { compactLines, lineFromCatalog, primaryLine } from '@/engine/quantify'
import { IDENTITY_TRANSFORM } from '@/types'
import type { ElementRecord, Vec2 } from '@/types'
import { useEditorStore } from '@/store/editorStore'
import { isSelfIntersecting, polygonArea, polygonPerimeter } from '@/geometry/polygon'
import { createHorizontalShape } from '@/geometry/shape'
import { defaultPlacement } from '@/utils/levels'
import { useElementBaseY } from '@/hooks/useElementBaseY'
import { elementClick, ghostMaterial, materialKey, SELECTION_COLOR } from '@/modules/shared'
import { nextIndex, polygonClick } from '@/modules/drawing'
import {
  CODES,
  CONCRETE_COLOR,
  reinforcedConcreteLines,
  steelRateField,
  useLevelTop,
} from '@/modules/structure/common'

/** Concrete topping over a precast (treliçada) slab, m³/m² */
const TOPPING = 0.04
/** Distribution mesh + negative reinforcement for precast slabs, kg/m² */
const PRECAST_STEEL = 1.2

/** 'teto': top at the story height (under the level above) · 'piso': top at the level's base */
export type SlabMode = 'teto' | 'piso'

export interface SlabProps {
  vertices: Vec2[]
  mode: SlabMode
  kind: string
  thickness: number
  steelRate: number
  color: string
}

export function getSlabProps(el: ElementRecord): SlabProps {
  const p = el.props
  return {
    vertices: (p.vertices as Vec2[]) ?? [],
    mode: p.mode === 'piso' ? 'piso' : 'teto',
    kind: String(p.kind ?? 'macica'),
    thickness: Number(p.thickness ?? 0.1),
    steelRate: Number(p.steelRate ?? 80),
    color: String(p.color ?? CONCRETE_COLOR),
  }
}

export function slabMeasures(el: ElementRecord) {
  const s = getSlabProps(el)
  const area = polygonArea(s.vertices)
  const precast = s.kind === 'trelicada'
  const concrete = precast ? area * TOPPING : area * s.thickness
  return {
    ...s,
    area,
    perimeter: polygonPerimeter(s.vertices),
    precast,
    concrete,
    steel: precast ? area * PRECAST_STEEL : concrete * s.steelRate,
  }
}

function SlabMesh({ element, selected, ghost, onSelect }: ElementRenderProps) {
  const levelTop = useLevelTop(element)
  const baseY = useElementBaseY(element)
  const { vertices, thickness, color, mode } = getSlabProps(element)
  if (vertices.length < 3) return null
  // Piso: the slab's top is the level itself (finishes go on top of it).
  const top = mode === 'piso' ? baseY : levelTop
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, top - thickness, 0]}
      onClick={elementClick(element.id, onSelect, ghost)}
      userData={{ elementId: element.id }}
    >
      <extrudeGeometry args={[createHorizontalShape(vertices), { depth: thickness, bevelEnabled: false }]} />
      <meshStandardMaterial key={materialKey(ghost)} color={color} roughness={0.9} {...ghostMaterial(ghost)} />
      {selected && <Outlines thickness={2.5} color={SELECTION_COLOR} />}
    </mesh>
  )
}

export const slabModule: ElementModule = {
  type: 'slab',
  label: 'Laje',
  package: 'estrutural',
  defaultProps: {
    vertices: [],
    mode: 'teto',
    kind: 'macica',
    thickness: 0.1,
    steelRate: 80,
    color: CONCRETE_COLOR,
  },
  defaultName: (i) => `L${i}`,
  create: ({ props, name, relations, placement }) => ({
    type: 'slab',
    name: name ?? 'Laje',
    transform: { ...IDENTITY_TRANSFORM },
    props: { ...slabModule.defaultProps, ...props },
    relations: relations ?? {},
    placement: placement ?? defaultPlacement(''),
  }),
  validate: (el) => {
    const { vertices } = getSlabProps(el)
    if (vertices.length < 3) return 'Laje precisa de pelo menos 3 vértices'
    if (isSelfIntersecting(vertices)) return 'Polígono com auto-interseção'
    return null
  },
  geometry: (el) => {
    const s = getSlabProps(el)
    return { vertices: s.vertices, thickness: s.thickness }
  },
  quantify: (el, ctx) => {
    const m = slabMeasures(el)
    const shoring = lineFromCatalog(ctx.catalog, CODES.shoring, m.area, 'laje', el.id, el.type)
    if (m.precast) {
      return compactLines([
        lineFromCatalog(ctx.catalog, CODES.precastSlab, m.area, 'laje', el.id, el.type),
        primaryLine(lineFromCatalog(ctx.catalog, CODES.concrete, m.concrete, 'laje', el.id, el.type)),
        lineFromCatalog(ctx.catalog, CODES.steel, m.steel, 'laje', el.id, el.type),
        shoring,
      ])
    }
    return compactLines([
      ...reinforcedConcreteLines(ctx, el, 'laje', m.concrete, { code: CODES.formSlab, area: m.area }, m.steelRate),
      shoring,
    ])
  },
  propertiesSchema: [
    {
      key: 'mode',
      label: 'Posição',
      type: 'select',
      options: [
        { value: 'teto', label: 'Teto — no alto do pavimento' },
        { value: 'piso', label: 'Piso — na base do pavimento' },
      ],
    },
    {
      key: 'kind',
      label: 'Tipo',
      type: 'select',
      options: [
        { value: 'macica', label: 'Maciça (moldada no local)' },
        { value: 'trelicada', label: 'Pré-moldada treliçada + capa 4cm' },
      ],
    },
    { key: 'thickness', label: 'Espessura', type: 'number', unit: 'm', min: 0.08, max: 0.35, step: 0.01 },
    steelRateField(80),
    { key: 'color', label: 'Cor', type: 'color' },
  ],
  tools: [
    {
      id: 'slab.draw',
      label: 'Laje',
      icon: 'slab',
      elementType: 'slab',
      onPointerDown: (event) =>
        polygonClick(event, 'da laje', (vertices) => {
          useEditorStore.getState().addElement(
            slabModule.create({ name: slabModule.defaultName(nextIndex('slab')), props: { vertices } }),
          )
        }),
    },
  ],
  Render: memo(SlabMesh),
}
