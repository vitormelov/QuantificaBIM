import { memo } from 'react'
import { Outlines } from '@react-three/drei'
import type { ElementModule, ElementRenderProps } from '@/engine/types'
import { compactLines } from '@/engine/quantify'
import { IDENTITY_TRANSFORM } from '@/types'
import type { ElementRecord, Vec2 } from '@/types'
import { useEditorStore } from '@/store/editorStore'
import { useElementBaseY } from '@/hooks/useElementBaseY'
import { defaultPlacement } from '@/utils/levels'
import { acceptDrawClick } from '@/utils/drawGuard'
import { elementClick, ghostMaterial, materialKey, SELECTION_COLOR } from '@/modules/shared'
import { nextIndex } from '@/modules/drawing'
import {
  activeLevelHeight,
  CODES,
  CONCRETE_COLOR,
  reinforcedConcreteLines,
  steelRateField,
} from '@/modules/structure/common'

export interface ColumnProps {
  position: Vec2
  width: number
  depth: number
  height: number
  rotation: string
  steelRate: number
  color: string
}

export function getColumnProps(el: ElementRecord): ColumnProps {
  const p = el.props
  return {
    position: (p.position as Vec2) ?? [0, 0],
    width: Number(p.width ?? 0.15),
    depth: Number(p.depth ?? 0.3),
    height: Number(p.height ?? 3),
    rotation: String(p.rotation ?? '0'),
    steelRate: Number(p.steelRate ?? 110),
    color: String(p.color ?? CONCRETE_COLOR),
  }
}

export function columnMeasures(el: ElementRecord) {
  const c = getColumnProps(el)
  const concrete = c.width * c.depth * c.height
  return {
    ...c,
    concrete,
    form: 2 * (c.width + c.depth) * c.height,
    steel: concrete * c.steelRate,
  }
}

function ColumnMesh({ element, selected, ghost, onSelect }: ElementRenderProps) {
  const baseY = useElementBaseY(element)
  const c = getColumnProps(element)
  const turned = c.rotation === '90'
  return (
    <mesh
      position={[c.position[0], baseY + c.height / 2, c.position[1]]}
      onClick={elementClick(element.id, onSelect, ghost)}
      userData={{ elementId: element.id }}
    >
      <boxGeometry args={turned ? [c.depth, c.height, c.width] : [c.width, c.height, c.depth]} />
      <meshStandardMaterial key={materialKey(ghost)} color={c.color} roughness={0.85} {...ghostMaterial(ghost)} />
      {selected && <Outlines thickness={2.5} color={SELECTION_COLOR} />}
    </mesh>
  )
}

export const columnModule: ElementModule = {
  type: 'column',
  label: 'Pilar',
  package: 'estrutural',
  defaultProps: {
    position: [0, 0],
    width: 0.15,
    depth: 0.3,
    height: 3,
    rotation: '0',
    steelRate: 110,
    color: CONCRETE_COLOR,
  },
  defaultName: (i) => `P${i}`,
  create: ({ props, name, relations, placement }) => ({
    type: 'column',
    name: name ?? 'Pilar',
    transform: { ...IDENTITY_TRANSFORM },
    props: { ...columnModule.defaultProps, ...props },
    relations: relations ?? {},
    placement: placement ?? defaultPlacement(''),
  }),
  geometry: (el) => {
    const c = getColumnProps(el)
    return { height: c.height, thickness: c.width }
  },
  quantify: (el, ctx) => {
    const m = columnMeasures(el)
    return compactLines(
      reinforcedConcreteLines(ctx, el, 'pilar', m.concrete, { code: CODES.formFrame, area: m.form }, m.steelRate),
    )
  },
  propertiesSchema: [
    { key: 'width', label: 'Seção b', type: 'number', unit: 'm', min: 0.12, max: 1.5, step: 0.01 },
    { key: 'depth', label: 'Seção h', type: 'number', unit: 'm', min: 0.12, max: 1.5, step: 0.01 },
    { key: 'height', label: 'Altura', type: 'number', unit: 'm', min: 1, max: 10, step: 0.05 },
    {
      key: 'rotation',
      label: 'Orientação',
      type: 'select',
      options: [
        { value: '0', label: 'h no eixo Y' },
        { value: '90', label: 'h no eixo X (girado 90°)' },
      ],
    },
    steelRateField(110),
    { key: 'color', label: 'Cor', type: 'color' },
  ],
  tools: [
    {
      id: 'column.place',
      label: 'Pilar',
      icon: 'column',
      elementType: 'column',
      onPointerDown: (event) => {
        if (!acceptDrawClick(event.snapped, 150)) return
        useEditorStore.getState().addElement(
          columnModule.create({
            name: columnModule.defaultName(nextIndex('column')),
            // Full story height by default: from this level up to the next one.
            props: { position: event.snapped, height: activeLevelHeight() },
          }),
        )
      },
    },
  ],
  Render: memo(ColumnMesh),
}
