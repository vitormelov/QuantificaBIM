import { memo } from 'react'
import { Outlines } from '@react-three/drei'
import type { ElementModule, ElementRenderProps } from '@/engine/types'
import { because, compactLines } from '@/engine/quantify'
import { distance2 } from '@/geometry/polygon'
import { formatNumber } from '@/utils/format'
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
  footingTopDepth,
  LINK_TOLERANCE,
  linkedFooting,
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

/**
 * Quantities of a column. When a footing is connected below it, the column also runs down
 * from its level to the top of the footing (arranque), which adds concrete, form and steel.
 */
export function columnMeasures(el: ElementRecord, elements: ElementRecord[] = []) {
  const c = getColumnProps(el)
  const footing = linkedFooting(el.id, elements)
  const arranque = footing && footing.placement.levelId === el.placement.levelId ? footingTopDepth(footing) : 0
  const totalHeight = c.height + arranque
  const concrete = c.width * c.depth * totalHeight
  return {
    ...c,
    footing,
    arranque,
    totalHeight,
    concrete,
    form: 2 * (c.width + c.depth) * totalHeight,
    steel: concrete * c.steelRate,
  }
}

function ColumnMesh({ element, selected, ghost, onSelect }: ElementRenderProps) {
  const baseY = useElementBaseY(element)
  const elements = useEditorStore((s) => s.elements)
  const m = columnMeasures(element, elements)
  const turned = m.rotation === '90'
  // Bottom goes down to the connected footing (arranque); top stays at the story height.
  const bottom = baseY - m.arranque
  const h = m.totalHeight
  return (
    <mesh
      position={[m.position[0], bottom + h / 2, m.position[1]]}
      onClick={elementClick(element.id, onSelect, ghost)}
      userData={{ elementId: element.id }}
    >
      <boxGeometry args={turned ? [m.depth, h, m.width] : [m.width, h, m.depth]} />
      <meshStandardMaterial key={materialKey(ghost)} color={m.color} roughness={0.85} {...ghostMaterial(ghost)} />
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
    const m = columnMeasures(el, ctx.elements)
    const lines = reinforcedConcreteLines(ctx, el, 'pilar', m.concrete, { code: CODES.formFrame, area: m.form }, m.steelRate)
    if (m.arranque <= 0) return compactLines(lines)
    const why = `${formatNumber(m.height)} m de pavimento + ${formatNumber(m.arranque)} m de arranque até ${m.footing?.name ?? 'a sapata'}`
    return compactLines(lines.map((l) => because(l, why)))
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
        const store = useEditorStore.getState()
        const id = store.addElement(
          columnModule.create({
            name: columnModule.defaultName(nextIndex('column')),
            // Full story height by default: from this level up to the next one.
            props: { position: event.snapped, height: activeLevelHeight() },
          }),
        )
        // Placed over a free footing: connect them (the footing centers under the column).
        const footing = store.elements.find(
          (e) =>
            e.type === 'footing' &&
            e.placement.levelId === store.activeLevelId &&
            !e.props.columnId &&
            distance2(e.props.position as Vec2, event.snapped) < LINK_TOLERANCE,
        )
        if (footing) {
          store.updateElementProps(footing.id, { columnId: id, position: [...event.snapped] })
          const name = useEditorStore.getState().elements.find((e) => e.id === id)?.name
          store.notify(`${name} conectado à ${footing.name}`)
        }
      },
    },
  ],
  Render: memo(ColumnMesh),
}
