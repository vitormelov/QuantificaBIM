import { memo } from 'react'
import { Line, Outlines } from '@react-three/drei'
import type { ElementModule, ElementRenderProps } from '@/engine/types'
import { because, compactLines, lineFromCatalog } from '@/engine/quantify'
import { IDENTITY_TRANSFORM } from '@/types'
import type { ElementRecord, QuantityLineItem, Vec2 } from '@/types'
import { useEditorStore } from '@/store/editorStore'
import { useElementBaseY } from '@/hooks/useElementBaseY'
import { defaultPlacement } from '@/utils/levels'
import { acceptDrawClick } from '@/utils/drawGuard'
import { distance2 } from '@/geometry/polygon'
import { formatNumber } from '@/utils/format'
import { elementClick, ghostMaterial, materialKey, SELECTION_COLOR } from '@/modules/shared'
import { nextIndex } from '@/modules/drawing'
import {
  CALICE_GAP,
  CODES,
  columnFootprint,
  CONCRETE_COLOR,
  LINK_TOLERANCE,
  linkedColumn,
  reinforcedConcreteLines,
  steelRateField,
} from '@/modules/structure/common'

export interface FootingProps {
  position: Vec2
  width: number
  length: number
  height: number
  depth: number
  steelRate: number
  color: string
  /** Connected column id ('' = none) */
  columnId: string
  calice: boolean
  /** 'pilar': opening = connected column + clearance · 'manual': caliceInnerB × caliceInnerL */
  caliceFit: 'pilar' | 'manual'
  caliceInnerB: number
  caliceInnerL: number
  caliceWall: number
  caliceHeight: number
}

export function getFootingProps(el: ElementRecord): FootingProps {
  const p = el.props
  return {
    position: (p.position as Vec2) ?? [0, 0],
    width: Number(p.width ?? 0.8),
    length: Number(p.length ?? 0.8),
    height: Number(p.height ?? 0.4),
    depth: Number(p.depth ?? 1.5),
    steelRate: Number(p.steelRate ?? 60),
    color: String(p.color ?? CONCRETE_COLOR),
    columnId: String(p.columnId ?? ''),
    calice: p.calice === 'sim',
    caliceFit: p.caliceFit === 'manual' ? 'manual' : 'pilar',
    caliceInnerB: Number(p.caliceInnerB ?? 0.25),
    caliceInnerL: Number(p.caliceInnerL ?? 0.4),
    caliceWall: Number(p.caliceWall ?? 0.15),
    caliceHeight: Number(p.caliceHeight ?? 0.6),
  }
}

/**
 * The cálice (socket for a precast column) as it is built: inner opening along X/Z.
 * With fit 'pilar' and a connected column, the opening follows the column + 5cm per side.
 */
export function caliceGeometry(el: ElementRecord, elements: ElementRecord[] = []) {
  const f = getFootingProps(el)
  if (!f.calice) return null
  const column = linkedColumn(el, elements)
  const fromColumn = f.caliceFit === 'pilar' && column
  const [colX, colZ] = column ? columnFootprint(column) : [0, 0]
  const innerB = fromColumn ? colX + 2 * CALICE_GAP : f.caliceInnerB
  const innerL = fromColumn ? colZ + 2 * CALICE_GAP : f.caliceInnerL
  const outerB = innerB + 2 * f.caliceWall
  const outerL = innerL + 2 * f.caliceWall
  const h = f.caliceHeight
  const concrete = (outerB * outerL - innerB * innerL) * h
  return {
    innerB,
    innerL,
    outerB,
    outerL,
    wall: f.caliceWall,
    height: h,
    fromColumn: Boolean(fromColumn),
    concrete,
    // inner + outer faces
    form: 2 * (innerB + innerL) * h + 2 * (outerB + outerL) * h,
    steel: concrete * f.steelRate,
    outerVolume: outerB * outerL * h,
  }
}

/** Quantities that define a footing, shared by the budget, the rules and the properties panel. */
export function footingMeasures(el: ElementRecord, elements: ElementRecord[] = []) {
  const f = getFootingProps(el)
  const concrete = f.width * f.length * f.height
  const excavation = (f.width + 0.4) * (f.length + 0.4) * f.depth
  const leanArea = (f.width + 0.1) * (f.length + 0.1)
  const calice = caliceGeometry(el, elements)
  return {
    ...f,
    concrete,
    form: 2 * (f.width + f.length) * f.height,
    steel: concrete * f.steelRate,
    excavation,
    leanArea,
    calice,
    // The cálice (filled later by the column and grout) also takes space away from the backfill.
    backfill: Math.max(0, excavation - concrete - leanArea * 0.05 - (calice?.outerVolume ?? 0)),
  }
}

/** Connects a footing to a column (centering it under the column) or disconnects it. */
export function connectFooting(footing: ElementRecord, columnId: string | null) {
  const store = useEditorStore.getState()
  const column = columnId ? store.elements.find((e) => e.id === columnId) : undefined
  store.updateElementProps(
    footing.id,
    column ? { columnId: column.id, position: [...(column.props.position as Vec2)] } : { columnId: '' },
  )
}

/** Columns on the footing's level, nearest first — candidates for the connection. */
export function columnCandidates(footing: ElementRecord, elements: ElementRecord[]) {
  const pos = getFootingProps(footing).position
  return elements
    .filter((e) => e.type === 'column' && e.placement.levelId === footing.placement.levelId)
    .map((c) => ({ column: c, distance: distance2(c.props.position as Vec2, pos) }))
    .sort((a, b) => a.distance - b.distance)
}

function FootingMesh({ element, selected, ghost, onSelect }: ElementRenderProps) {
  const baseY = useElementBaseY(element)
  const elements = useEditorStore((s) => s.elements)
  const calice = caliceGeometry(element, elements)
  const f = getFootingProps(element)
  const [x, z] = f.position
  const hw = f.width / 2
  const hl = f.length / 2
  const groundY = baseY + 0.012
  const top = baseY - f.depth + f.height
  const material = (
    <meshStandardMaterial key={materialKey(ghost)} color={f.color} roughness={0.9} {...ghostMaterial(ghost)} />
  )

  // Cálice walls: two along X (full outer width) and two along Z between them.
  const walls: { pos: [number, number, number]; size: [number, number, number] }[] = []
  if (calice) {
    const cy = top + calice.height / 2
    const zOff = (calice.innerL + calice.wall) / 2
    const xOff = (calice.innerB + calice.wall) / 2
    walls.push(
      { pos: [x, cy, z - zOff], size: [calice.outerB, calice.height, calice.wall] },
      { pos: [x, cy, z + zOff], size: [calice.outerB, calice.height, calice.wall] },
      { pos: [x - xOff, cy, z], size: [calice.wall, calice.height, calice.innerL] },
      { pos: [x + xOff, cy, z], size: [calice.wall, calice.height, calice.innerL] },
    )
  }

  return (
    <group>
      <group onClick={elementClick(element.id, onSelect, ghost)} userData={{ elementId: element.id }}>
        <mesh position={[x, baseY - f.depth + f.height / 2, z]}>
          <boxGeometry args={[f.width, f.height, f.length]} />
          {material}
          {selected && <Outlines thickness={2.5} color={SELECTION_COLOR} />}
        </mesh>
        {walls.map((w, i) => (
          <mesh key={i} position={w.pos}>
            <boxGeometry args={w.size} />
            {material}
            {selected && <Outlines thickness={2} color={SELECTION_COLOR} />}
          </mesh>
        ))}
      </group>
      {/* The footing is buried: mark its footprint on the ground so you know where to click. */}
      {!ghost && (
        <Line
          points={[
            [x - hw, groundY, z - hl],
            [x + hw, groundY, z - hl],
            [x + hw, groundY, z + hl],
            [x - hw, groundY, z + hl],
            [x - hw, groundY, z - hl],
          ]}
          color={selected ? SELECTION_COLOR : '#64748b'}
          lineWidth={selected ? 2.5 : 1.5}
          dashed={!selected}
          dashSize={0.12}
          gapSize={0.08}
          raycast={() => null}
        />
      )}
    </group>
  )
}

const caliceOn = (el: ElementRecord) => el.props.calice === 'sim'
const caliceManual = (el: ElementRecord) => caliceOn(el) && el.props.caliceFit === 'manual'

export const footingModule: ElementModule = {
  type: 'footing',
  label: 'Sapata',
  package: 'estrutural',
  defaultProps: {
    position: [0, 0],
    width: 0.8,
    length: 0.8,
    height: 0.4,
    depth: 1.5,
    steelRate: 60,
    color: CONCRETE_COLOR,
    columnId: '',
    calice: 'nao',
    caliceFit: 'pilar',
    caliceInnerB: 0.25,
    caliceInnerL: 0.4,
    caliceWall: 0.15,
    caliceHeight: 0.6,
  },
  defaultName: (i) => `Sapata ${i}`,
  create: ({ props, name, relations, placement }) => ({
    type: 'footing',
    name: name ?? 'Sapata',
    transform: { ...IDENTITY_TRANSFORM },
    props: { ...footingModule.defaultProps, ...props },
    relations: relations ?? {},
    placement: placement ?? defaultPlacement(''),
  }),
  geometry: (el) => {
    const f = getFootingProps(el)
    return { height: f.height, thickness: f.width }
  },
  quantify: (el, ctx) => {
    // Excavation, lean concrete, backfill and bota-fora are deduced by the foundation rule.
    const m = footingMeasures(el, ctx.elements)
    const lines: (QuantityLineItem | null)[] = reinforcedConcreteLines(
      ctx,
      el,
      'fundação',
      m.concrete,
      { code: CODES.formFoundation, area: m.form },
      m.steelRate,
    )
    const c = m.calice
    if (c) {
      const f = (n: number) => formatNumber(n)
      const why = `cálice: abertura ${f(c.innerB)} × ${f(c.innerL)} m${c.fromColumn ? ' (pilar + 5cm de folga)' : ''}, paredes de ${f(c.wall)} m, altura ${f(c.height)} m`
      const line = (code: string, qty: number) =>
        because(lineFromCatalog(ctx.catalog, code, qty, 'fundação', el.id, el.type), why)
      lines.push(line(CODES.concrete, c.concrete), line(CODES.formFoundation, c.form), line(CODES.steel, c.steel))
    }
    return compactLines(lines)
  },
  propertiesSchema: [
    { key: 'width', label: 'Largura B (eixo X)', type: 'number', unit: 'm', min: 0.4, max: 5, step: 0.05 },
    { key: 'length', label: 'Comprimento L (eixo Y)', type: 'number', unit: 'm', min: 0.4, max: 5, step: 0.05 },
    { key: 'height', label: 'Altura h', type: 'number', unit: 'm', min: 0.2, max: 1.5, step: 0.05 },
    { key: 'depth', label: 'Profundidade do fundo', type: 'number', unit: 'm', min: 0.5, max: 5, step: 0.1 },
    {
      key: 'calice',
      label: 'Cálice (para pilar pré-moldado)',
      type: 'select',
      options: [
        { value: 'nao', label: 'Sem cálice' },
        { value: 'sim', label: 'Com cálice' },
      ],
    },
    {
      key: 'caliceFit',
      label: 'Abertura do cálice',
      type: 'select',
      options: [
        { value: 'pilar', label: 'Pelo pilar conectado (+5cm de folga)' },
        { value: 'manual', label: 'Digitar medidas' },
      ],
      showIf: caliceOn,
    },
    { key: 'caliceInnerB', label: 'Abertura interna (eixo X)', type: 'number', unit: 'm', min: 0.15, max: 1.5, step: 0.01, showIf: caliceManual },
    { key: 'caliceInnerL', label: 'Abertura interna (eixo Y)', type: 'number', unit: 'm', min: 0.15, max: 1.5, step: 0.01, showIf: caliceManual },
    { key: 'caliceWall', label: 'Espessura das paredes do cálice', type: 'number', unit: 'm', min: 0.08, max: 0.4, step: 0.01, showIf: caliceOn },
    { key: 'caliceHeight', label: 'Altura do cálice', type: 'number', unit: 'm', min: 0.2, max: 1.5, step: 0.05, showIf: caliceOn },
    steelRateField(60),
    { key: 'color', label: 'Cor', type: 'color' },
  ],
  tools: [
    {
      id: 'footing.place',
      label: 'Sapata',
      icon: 'footing',
      elementType: 'footing',
      onPointerDown: (event) => {
        if (!acceptDrawClick(event.snapped, 150)) return
        const store = useEditorStore.getState()
        // Placed under a column: connect to it right away.
        const column = store.elements.find(
          (e) =>
            e.type === 'column' &&
            e.placement.levelId === store.activeLevelId &&
            distance2(e.props.position as Vec2, event.snapped) < LINK_TOLERANCE &&
            !store.elements.some((f) => f.type === 'footing' && f.props.columnId === e.id),
        )
        store.addElement(
          footingModule.create({
            name: footingModule.defaultName(nextIndex('footing')),
            props: column
              ? { position: [...(column.props.position as Vec2)], columnId: column.id }
              : { position: event.snapped },
          }),
        )
        if (column) store.notify(`Sapata conectada ao ${column.name}`)
      },
    },
  ],
  Render: memo(FootingMesh),
}
