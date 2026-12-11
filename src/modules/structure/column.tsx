import { memo, useMemo } from 'react'
import * as THREE from 'three'
import type { ElementModule, ElementRenderProps } from '@/engine/types'
import { because, compactLines, lineFromCatalog } from '@/engine/quantify'
import { distance2 } from '@/geometry/polygon'
import { formatNumber } from '@/utils/format'
import { IDENTITY_TRANSFORM } from '@/types'
import type { ElementRecord, QuantityLineItem, Vec2 } from '@/types'
import { useEditorStore } from '@/store/editorStore'
import { useElementBaseY } from '@/hooks/useElementBaseY'
import { defaultPlacement } from '@/utils/levels'
import { acceptDrawClick } from '@/utils/drawGuard'
import { elementClick, ghostMaterial, materialKey, SelectionEdges } from '@/modules/shared'
import { nextIndex } from '@/modules/drawing'
import {
  activeLevelHeight,
  CODES,
  CONCRETE_COLOR,
  footingTopDepth,
  LINK_TOLERANCE,
  linkedFooting,
  steelRateField,
} from '@/modules/structure/common'

/** Finish layers a column can get, in the order they are applied */
export const COLUMN_FINISHES = [
  { id: 'chapisco', label: 'Chapisco' },
  { id: 'reboco', label: 'Reboco' },
  { id: 'massa', label: 'Massa corrida' },
  { id: 'pintura', label: 'Pintura' },
  { id: 'textura', label: 'Textura' },
] as const
export type ColumnFinish = (typeof COLUMN_FINISHES)[number]['id']

/** Quick combinations offered in the panel */
export const FINISH_PRESETS: { label: string; layers: ColumnFinish[] }[] = [
  { label: 'Aparente', layers: [] },
  { label: 'Reboco + pintura', layers: ['chapisco', 'reboco', 'massa', 'pintura'] },
  { label: 'Pintura no concreto', layers: ['pintura'] },
  { label: 'Textura no concreto', layers: ['textura'] },
]

export interface ColumnProps {
  /** Base center (world X/Z) */
  position: Vec2
  section: 'retangular' | 'circular'
  width: number
  depth: number
  diameter: number
  height: number
  rotation: string
  /** Inclination: horizontal offset of the top relative to the base (m) */
  topOffsetX: number
  topOffsetY: number
  finishes: ColumnFinish[]
  steelRate: number
  color: string
}

export function getColumnProps(el: ElementRecord): ColumnProps {
  const p = el.props
  return {
    position: (p.position as Vec2) ?? [0, 0],
    section: p.section === 'circular' ? 'circular' : 'retangular',
    width: Number(p.width ?? 0.15),
    depth: Number(p.depth ?? 0.3),
    diameter: Number(p.diameter ?? 0.3),
    height: Number(p.height ?? 3),
    rotation: String(p.rotation ?? '0'),
    topOffsetX: Number(p.topOffsetX ?? 0),
    topOffsetY: Number(p.topOffsetY ?? 0),
    finishes: Array.isArray(p.finishes) ? (p.finishes as ColumnFinish[]) : [],
    steelRate: Number(p.steelRate ?? 110),
    color: String(p.color ?? CONCRETE_COLOR),
  }
}

/**
 * Quantities of a column. The shaft above the level may be inclined (true length used);
 * when a footing is connected, a vertical arranque runs down to its top.
 */
export function columnMeasures(el: ElementRecord, elements: ElementRecord[] = []) {
  const c = getColumnProps(el)
  const footing = linkedFooting(el.id, elements)
  const arranque = footing && footing.placement.levelId === el.placement.levelId ? footingTopDepth(footing) : 0
  const circular = c.section === 'circular'
  const area = circular ? Math.PI * (c.diameter / 2) ** 2 : c.width * c.depth
  const perimeter = circular ? Math.PI * c.diameter : 2 * (c.width + c.depth)
  const offset = Math.hypot(c.topOffsetX, c.topOffsetY)
  const length = Math.hypot(c.height, offset)
  const inclination = (Math.atan2(offset, c.height) * 180) / Math.PI
  const totalLength = length + arranque
  const concrete = area * totalLength
  return {
    ...c,
    footing,
    arranque,
    circular,
    area,
    perimeter,
    length,
    inclination,
    totalLength,
    // kept for older callers: the column's full concrete length
    totalHeight: totalLength,
    concrete,
    form: perimeter * totalLength,
    steel: concrete * c.steelRate,
    // Finishes only on the exposed shaft (the arranque is buried)
    finishArea: perimeter * length,
  }
}

const FINISH_CODES: Record<ColumnFinish, (layers: ColumnFinish[]) => string> = {
  chapisco: () => '04.020.001',
  reboco: () => '04.020.010',
  massa: () => '09.002.001',
  // Over plaster: PVA on massa corrida; straight on concrete: acrylic with sealer
  pintura: (layers) => (layers.includes('reboco') ? '09.001.001' : '09.001.020'),
  textura: () => '09.004.001',
}

function ColumnMesh({ element, selected, ghost, onSelect }: ElementRenderProps) {
  const baseY = useElementBaseY(element)
  const elements = useEditorStore((s) => s.elements)
  const m = columnMeasures(element, elements)
  const [x, z] = m.position
  const turned = m.rotation === '90'

  // Inclined shaft: from the base point up to the offset top, oriented along that axis.
  const { center, quaternion } = useMemo(() => {
    const axis = new THREE.Vector3(m.topOffsetX, m.height, m.topOffsetY)
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.clone().normalize())
    return {
      center: [x + m.topOffsetX / 2, baseY + m.height / 2, z + m.topOffsetY / 2] as [number, number, number],
      quaternion: q,
    }
  }, [x, z, baseY, m.height, m.topOffsetX, m.topOffsetY])

  const material = (
    <meshStandardMaterial key={materialKey(ghost)} color={m.color} roughness={0.85} {...ghostMaterial(ghost)} />
  )
  const shape = (len: number) =>
    m.circular ? (
      <cylinderGeometry args={[m.diameter / 2, m.diameter / 2, len, 28]} />
    ) : (
      <boxGeometry args={turned ? [m.depth, len, m.width] : [m.width, len, m.depth]} />
    )

  return (
    <group onClick={elementClick(element.id, onSelect, ghost)} userData={{ elementId: element.id }}>
      <mesh position={center} quaternion={quaternion}>
        {shape(m.length)}
        {material}
        {selected && <SelectionEdges />}
      </mesh>
      {m.arranque > 0 && (
        <mesh position={[x, baseY - m.arranque / 2, z]}>
          {shape(m.arranque)}
          {material}
          {selected && <SelectionEdges />}
        </mesh>
      )}
    </group>
  )
}

const isRect = (el: ElementRecord) => el.props.section !== 'circular'
const isCircular = (el: ElementRecord) => el.props.section === 'circular'

export const columnModule: ElementModule = {
  type: 'column',
  label: 'Pilar',
  package: 'estrutural',
  defaultProps: {
    position: [0, 0],
    section: 'retangular',
    width: 0.15,
    depth: 0.3,
    diameter: 0.3,
    height: 3,
    rotation: '0',
    topOffsetX: 0,
    topOffsetY: 0,
    finishes: [],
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
    return { height: c.height, thickness: c.section === 'circular' ? c.diameter : c.width }
  },
  quantify: (el, ctx) => {
    const m = columnMeasures(el, ctx.elements)
    const f = (n: number) => formatNumber(n)
    const parts = [`${f(m.length)} m de pilar${m.inclination > 0.05 ? ` (inclinado ${f(m.inclination)}°)` : ''}`]
    if (m.arranque > 0) parts.push(`${f(m.arranque)} m de arranque até ${m.footing?.name ?? 'a sapata'}`)
    const why = parts.join(' + ')
    const line = (code: string, qty: number, reason: string) =>
      because(lineFromCatalog(ctx.catalog, code, qty, 'pilar', el.id, el.type), reason)
    const lines: (QuantityLineItem | null)[] = [
      { ...line(CODES.concrete, m.concrete, why)!, primary: true },
      line(
        m.circular ? CODES.formTube : CODES.formFrame,
        m.form,
        m.circular ? `forma tubular Ø${Math.round(m.diameter * 100)}cm · ${why}` : why,
      ),
      line(CODES.steel, m.steel, why),
    ]
    for (const layer of COLUMN_FINISHES) {
      if (!m.finishes.includes(layer.id)) continue
      lines.push(
        line(
          FINISH_CODES[layer.id](m.finishes),
          m.finishArea,
          `revestimento: ${f(m.finishArea)} m² de face exposta (perímetro ${f(m.perimeter)} m × ${f(m.length)} m)`,
        ),
      )
    }
    return compactLines(lines)
  },
  propertiesSchema: [
    {
      key: 'section',
      label: 'Seção',
      type: 'select',
      options: [
        { value: 'retangular', label: 'Quadrada / retangular' },
        { value: 'circular', label: 'Circular' },
      ],
    },
    { key: 'width', label: 'Seção b', type: 'number', unit: 'm', min: 0.12, max: 1.5, step: 0.01, showIf: isRect },
    { key: 'depth', label: 'Seção h', type: 'number', unit: 'm', min: 0.12, max: 1.5, step: 0.01, showIf: isRect },
    { key: 'diameter', label: 'Diâmetro', type: 'number', unit: 'm', min: 0.15, max: 1.5, step: 0.05, showIf: isCircular },
    { key: 'height', label: 'Altura (vertical)', type: 'number', unit: 'm', min: 1, max: 10, step: 0.05 },
    {
      key: 'rotation',
      label: 'Orientação',
      type: 'select',
      options: [
        { value: '0', label: 'h no eixo Y' },
        { value: '90', label: 'h no eixo X (girado 90°)' },
      ],
      showIf: isRect,
    },
    { key: 'topOffsetX', label: 'Inclinação: topo deslocado em X', type: 'number', unit: 'm', min: -5, max: 5, step: 0.05 },
    { key: 'topOffsetY', label: 'Inclinação: topo deslocado em Y', type: 'number', unit: 'm', min: -5, max: 5, step: 0.05 },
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
