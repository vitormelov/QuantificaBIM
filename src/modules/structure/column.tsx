import { memo, useMemo } from 'react'
import * as THREE from 'three'
import type { ElementModule, ElementRenderProps } from '@/engine/types'
import { because, compactLines, lineFromCatalog } from '@/engine/quantify'
import { distance2 } from '@/geometry/polygon'
import { formatNumber } from '@/utils/format'
import { IDENTITY_TRANSFORM } from '@/types'
import type { ElementRecord, Level, QuantityLineItem, Vec2 } from '@/types'
import { useEditorStore } from '@/store/editorStore'
import { useElementBaseY } from '@/hooks/useElementBaseY'
import { defaultPlacement } from '@/utils/levels'
import { acceptDrawClick } from '@/utils/drawGuard'
import { elementClick, ghostMaterial, materialKey, SelectionEdges } from '@/modules/shared'
import { lookField, SurfaceMaterial } from '@/modules/appearance'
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
// thickness: real (m); color null = uses the column's "cor do acabamento"
export const COLUMN_FINISHES = [
  { id: 'reboco', label: 'Chapisco + reboco', thickness: 0.025, color: '#d6ccb9' },
  { id: 'gesso', label: 'Reboco de gesso', thickness: 0.01, color: '#f3f1ec' },
  { id: 'pintura', label: 'Massa + pintura', thickness: 0.003, color: null },
  { id: 'textura', label: 'Textura', thickness: 0.003, color: null },
  { id: 'porcelanato', label: 'Porcelanato', thickness: 0.015, color: null },
] as const
export type ColumnFinish = (typeof COLUMN_FINISHES)[number]['id']
type FinishDef = (typeof COLUMN_FINISHES)[number]

export const DEFAULT_FINISH_COLOR = '#e9e3d6'
/** Color a layer is drawn with (also used by the panel's legend) */
export function finishColor(f: FinishDef, columnFinishColor: string) {
  return f.color ?? columnFinishColor
}
/** Older projects had chapisco/massa as separate layers: fold them into the merged ones */
function normalizeFinishes(raw: unknown): ColumnFinish[] {
  if (!Array.isArray(raw)) return []
  const map: Record<string, ColumnFinish> = { chapisco: 'reboco', massa: 'pintura' }
  const ids = new Set(raw.map((r) => map[String(r)] ?? String(r)))
  return COLUMN_FINISHES.map((f) => f.id).filter((id) => ids.has(id))
}

/** Layers that take the "cor do acabamento" */
export const COLORED_FINISHES: ColumnFinish[] = ['pintura', 'textura', 'porcelanato']

/** Quick combinations offered in the panel */
export const FINISH_PRESETS: { label: string; layers: ColumnFinish[] }[] = [
  { label: 'Aparente', layers: [] },
  { label: 'Reboco + pintura', layers: ['reboco', 'pintura'] },
  { label: 'Gesso + pintura', layers: ['gesso', 'pintura'] },
  { label: 'Pintura no concreto', layers: ['pintura'] },
  { label: 'Textura no concreto', layers: ['textura'] },
  { label: 'Porcelanato', layers: ['reboco', 'porcelanato'] },
]

// Thin layers are exaggerated a bit so they can be seen in 3D.
const MIN_VISUAL_THICKNESS = 0.008
const TILE = 0.6

// --- procedural textures (cached per kind, cloned per mesh for the repeat) ---
const textureCache = new Map<string, THREE.CanvasTexture>()
function seeded(seed: number) {
  let x = seed
  return () => ((x = (x * 16807) % 2147483647) - 1) / 2147483646
}
function baseTexture(kind: 'textura' | 'porcelanato') {
  const hit = textureCache.get(kind)
  if (hit) return hit
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')!
  const rnd = seeded(kind.length * 977)
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, size, size)
  if (kind === 'porcelanato') {
    // one 60x60 tile: faint veins + grout on the edges
    g.strokeStyle = 'rgba(0,0,0,0.06)'
    for (let i = 0; i < 6; i++) {
      g.beginPath()
      g.moveTo(rnd() * size, 0)
      g.bezierCurveTo(rnd() * size, size / 3, rnd() * size, (2 * size) / 3, rnd() * size, size)
      g.lineWidth = 1 + rnd() * 2
      g.stroke()
    }
    g.fillStyle = '#8a857c'
    g.fillRect(0, 0, size, 4)
    g.fillRect(0, 0, 4, size)
  } else {
    for (let i = 0; i < 5000; i++) {
      const v = Math.floor(rnd() * 120 + 150)
      g.fillStyle = `rgba(${v},${v},${v},0.35)`
      const r = 1 + rnd() * 1.5
      g.beginPath()
      g.arc(rnd() * size, rnd() * size, r, 0, Math.PI * 2)
      g.fill()
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  textureCache.set(kind, tex)
  return tex
}

export interface ColumnProps {
  /** Base center (world X/Z) */
  position: Vec2
  section: 'retangular' | 'circular'
  width: number
  depth: number
  diameter: number
  /** Vertical height actually used (fixed, or resolved up to the next level) */
  height: number
  /** 'altura': fixed height · 'pavimento': up to the next level, plus topOffset */
  topMode: 'altura' | 'pavimento'
  /** Top relative to the next level's floor (m): +0.10 is 10 cm above, −0.10 below */
  topOffset: number
  rotation: string
  /** Inclination: horizontal offset of the top relative to the base (m) */
  topOffsetX: number
  topOffsetY: number
  finishes: ColumnFinish[]
  finishColor: string
  steelRate: number
  color: string
}

/**
 * Height of a column: fixed, or (like Revit's "top constraint") from its base up to the
 * next level's floor, shifted by topOffset.
 */
export function columnHeight(el: ElementRecord, levels: Level[] = useEditorStore.getState().levels): number {
  const p = el.props
  if (p.topMode !== 'pavimento') return Number(p.height ?? 3)
  const own = levels.find((l) => l.id === el.placement.levelId)
  if (!own) return Number(p.height ?? 3)
  const next = levels.filter((l) => l.elevation > own.elevation + 1e-6).sort((a, b) => a.elevation - b.elevation)[0]
  const top = (next ? next.elevation : own.elevation + own.height) + Number(p.topOffset ?? 0)
  const base = own.elevation + Number(el.placement.offset ?? 0)
  return Math.max(0.1, top - base)
}

export function getColumnProps(el: ElementRecord): ColumnProps {
  const p = el.props
  return {
    position: (p.position as Vec2) ?? [0, 0],
    section: p.section === 'circular' ? 'circular' : 'retangular',
    width: Number(p.width ?? 0.15),
    depth: Number(p.depth ?? 0.3),
    diameter: Number(p.diameter ?? 0.3),
    height: columnHeight(el),
    topMode: p.topMode === 'pavimento' ? 'pavimento' : 'altura',
    topOffset: Number(p.topOffset ?? 0),
    rotation: String(p.rotation ?? '0'),
    topOffsetX: Number(p.topOffsetX ?? 0),
    topOffsetY: Number(p.topOffsetY ?? 0),
    finishes: normalizeFinishes(p.finishes),
    finishColor: String(p.finishColor ?? DEFAULT_FINISH_COLOR),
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

/** Services of each finish option (some options bundle more than one service) */
const FINISH_SERVICES: Record<ColumnFinish, (layers: ColumnFinish[]) => { code: string; what: string }[]> = {
  reboco: () => [
    { code: '04.020.001', what: 'chapisco' },
    { code: '04.020.010', what: 'reboco' },
  ],
  gesso: () => [{ code: '04.020.020', what: 'reboco de gesso' }],
  // Over plaster: PVA; straight on concrete: acrylic with sealer
  pintura: (layers) => [
    { code: '09.002.001', what: 'massa corrida' },
    { code: '09.002.010', what: 'lixamento da massa' },
    {
      code: layers.includes('reboco') || layers.includes('gesso') ? '09.001.001' : '09.001.020',
      what: 'pintura',
    },
  ],
  textura: () => [{ code: '09.004.001', what: 'textura' }],
  porcelanato: () => [{ code: '04.030.001', what: 'porcelanato' }],
}

/** One finish layer drawn as a shell around the shaft, bottom-aligned with it */
function FinishShell({
  layer,
  grow,
  len,
  shaftLength,
  m,
  turned,
  ghost,
  selected,
}: {
  layer: FinishDef
  grow: number
  len: number
  shaftLength: number
  m: ReturnType<typeof columnMeasures>
  turned: boolean
  ghost?: boolean
  selected: boolean
}) {
  const kind = layer.id === 'textura' || layer.id === 'porcelanato' ? layer.id : null
  const around = m.circular ? Math.PI * (m.diameter + 2 * grow) : 0
  const map = useMemo(() => {
    if (!kind) return null
    const t = baseTexture(kind).clone()
    t.needsUpdate = true
    const scale = kind === 'porcelanato' ? TILE : 0.35
    const u = m.circular ? around : Math.max(m.width, m.depth)
    t.repeat.set(Math.max(1, u / scale), Math.max(1, len / scale))
    return t
  }, [kind, around, m.circular, m.width, m.depth, len])
  const color = finishColor(layer, m.finishColor)
  return (
    <mesh position={[0, (len - shaftLength) / 2, 0]}>
      {m.circular ? (
        <cylinderGeometry args={[m.diameter / 2 + grow, m.diameter / 2 + grow, len, 36]} />
      ) : (
        <boxGeometry
          args={turned ? [m.depth + 2 * grow, len, m.width + 2 * grow] : [m.width + 2 * grow, len, m.depth + 2 * grow]}
        />
      )}
      <meshStandardMaterial
        key={materialKey(ghost)}
        color={color}
        map={map}
        roughness={layer.id === 'porcelanato' ? 0.25 : layer.id === 'pintura' ? 0.6 : 0.95}
        {...ghostMaterial(ghost)}
      />
      {selected && <SelectionEdges />}
    </mesh>
  )
}

function ColumnMesh({ element, selected, ghost, onSelect }: ElementRenderProps) {
  const baseY = useElementBaseY(element)
  const elements = useEditorStore((s) => s.elements)
  // Columns that go up to the next level follow changes in the levels' heights.
  useEditorStore((s) => s.levels)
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

  const material = <SurfaceMaterial kind="concreto" element={element} color={m.color} roughness={0.85} ghost={ghost} />
  const shape = (len: number) =>
    m.circular ? (
      <cylinderGeometry args={[m.diameter / 2, m.diameter / 2, len, 28]} />
    ) : (
      <boxGeometry args={turned ? [m.depth, len, m.width] : [m.width, len, m.depth]} />
    )

  // Finish layers, inner to outer, each covering the whole exposed shaft.
  const layers = COLUMN_FINISHES.filter((f) => m.finishes.includes(f.id))
  let grow = 0
  const shells = layers.map((layer) => {
    grow += Math.max(layer.thickness, MIN_VISUAL_THICKNESS)
    return { layer, grow, len: m.length }
  })

  return (
    <group onClick={elementClick(element.id, onSelect, ghost)} userData={{ elementId: element.id }}>
      <group position={center} quaternion={quaternion}>
        <mesh>
          {shape(m.length)}
          {material}
          {selected && shells.length === 0 && <SelectionEdges />}
        </mesh>
        {shells.map((s, i) => (
          <FinishShell
            key={s.layer.id}
            layer={s.layer}
            grow={s.grow}
            len={s.len}
            shaftLength={m.length}
            m={m}
            turned={turned}
            ghost={ghost}
            selected={selected && i === shells.length - 1}
          />
        ))}
      </group>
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
    // Old columns (no topMode saved) keep their fixed height; new ones get 'pavimento'.
    topMode: 'altura',
    topOffset: 0,
    rotation: '0',
    topOffsetX: 0,
    topOffsetY: 0,
    finishes: [],
    finishColor: DEFAULT_FINISH_COLOR,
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
      for (const svc of FINISH_SERVICES[layer.id](m.finishes)) {
        lines.push(
          line(
            svc.code,
            m.finishArea,
            `${svc.what === layer.label.toLowerCase() ? svc.what : `${layer.label.toLowerCase()} (${svc.what})`}: ${f(m.finishArea)} m² de face exposta (perímetro ${f(m.perimeter)} m × ${f(m.length)} m)`,
          ),
        )
      }
    }
    return compactLines(lines)
  },
  propertiesSchema: [
    lookField,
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
    {
      key: 'topMode',
      label: 'Topo do pilar',
      type: 'select',
      options: [
        { value: 'pavimento', label: 'Até o próximo pavimento' },
        { value: 'altura', label: 'Altura fixa' },
      ],
    },
    {
      key: 'topOffset',
      label: 'Topo em relação ao pavimento de cima (+ acima / − abaixo)',
      type: 'number',
      unit: 'm',
      min: -5,
      max: 5,
      step: 0.01,
      showIf: (el) => el.props.topMode === 'pavimento',
    },
    {
      key: 'height',
      label: 'Altura (vertical)',
      type: 'number',
      unit: 'm',
      min: 0.1,
      max: 10,
      step: 0.05,
      showIf: (el) => el.props.topMode !== 'pavimento',
    },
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
    { key: 'color', label: 'Cor do concreto', type: 'color' },
    {
      key: 'finishColor',
      label: 'Cor do acabamento (pintura, textura, porcelanato)',
      type: 'color',
      showIf: (el) => getColumnProps(el).finishes.some((f) => COLORED_FINISHES.includes(f)),
    },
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
            props: { position: event.snapped, height: activeLevelHeight(), topMode: 'pavimento', topOffset: 0 },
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
