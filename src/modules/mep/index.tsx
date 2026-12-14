import { memo, useMemo } from 'react'
import * as THREE from 'three'
import type { ElementModule, ElementRenderProps, ToolDefinition } from '@/engine/types'
import { because, compactLines, lineFromCatalog } from '@/engine/quantify'
import { IDENTITY_TRANSFORM } from '@/types'
import type { ElementRecord, Vec2 } from '@/types'
import { useEditorStore } from '@/store/editorStore'
import { useElementBaseY } from '@/hooks/useElementBaseY'
import { acceptDrawClick } from '@/utils/drawGuard'
import { elementClick, ghostMaterial, materialKey, SelectionEdges } from '@/modules/shared'
import { chainClick } from '@/modules/drawing'
import { defaultPlacement } from '@/utils/levels'
import { formatNumber } from '@/utils/format'
import {
  MEP_SYSTEMS,
  MEP_SYSTEM_IDS,
  mepPointCode,
  mepPointToolId,
  mepRunCode,
  mepRunToolId,
  type MepPointKind,
  type MepRunKind,
  type MepSystemId,
} from '@/data/mepCatalog'

/*
 * Instalações: points (one click: tomada, registro, câmera, extintor…) and runs (drawn segment
 * by segment: eletroduto, tubo, cabo…), each of one system (elétrica, hidráulica…), at a
 * height above its level's floor. Budget: one composition per point, metres per run.
 */

const num = (v: unknown) => (v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null)
const sysOf = (v: unknown): MepSystemId => (MEP_SYSTEM_IDS.includes(v as MepSystemId) ? (v as MepSystemId) : 'eletrica')

export function getMepPoint(el: ElementRecord) {
  const p = el.props
  const system = sysOf(p.system)
  const kinds = MEP_SYSTEMS[system].points as MepPointKind[]
  const kind = kinds.find((k) => k.id === p.kind) ?? kinds[0]
  return {
    system,
    kind,
    position: (p.position as Vec2) ?? [0, 0],
    height: num(p.height) ?? kind.height,
  }
}

export function getMepRun(el: ElementRecord) {
  const p = el.props
  const system = sysOf(p.system)
  const kinds = MEP_SYSTEMS[system].runs as MepRunKind[]
  const kind = kinds.find((k) => k.id === p.kind) ?? kinds[0]
  const start = (p.start as Vec2) ?? [0, 0]
  const end = (p.end as Vec2) ?? [1, 0]
  const height = num(p.height) ?? kind.height
  // A run may go up or down (prumada): its end is at another height.
  const endHeight = num(p.endHeight) ?? height
  const length = Math.hypot(end[0] - start[0], end[1] - start[1], endHeight - height)
  return { system, kind, start, end, height, endHeight, length }
}

const SIZE: Record<MepPointKind['shape'], [number, number, number]> = {
  caixa: [0.12, 0.12, 0.06],
  teto: [0.3, 0.05, 0.3],
  armario: [0.6, 0.8, 0.2],
  piso: [0.35, 0.06, 0.35],
  tanque: [1.2, 0.9, 1.2],
  aparelho: [0.8, 0.3, 0.25],
  mastro: [0.08, 2, 0.08],
}

function PointMesh({ element, selected, ghost, onSelect }: ElementRenderProps) {
  const baseY = useElementBaseY(element)
  const m = getMepPoint(element)
  const color = MEP_SYSTEMS[m.system].color
  const [w, h, d] = SIZE[m.kind.shape]
  // Ceiling items hang below their height; the rest sit centred on it (floor items on the floor).
  const y = m.kind.shape === 'teto' ? m.height - h / 2 : m.kind.shape === 'piso' || m.kind.shape === 'tanque' || m.kind.shape === 'mastro' ? m.height + h / 2 : m.height
  const round = m.kind.shape === 'teto' || m.kind.shape === 'tanque'
  return (
    <group
      position={[m.position[0], baseY + y, m.position[1]]}
      onClick={elementClick(element.id, onSelect, ghost)}
      userData={{ elementId: element.id }}
    >
      <mesh>
        {round ? <cylinderGeometry args={[w / 2, w / 2, h, 24]} /> : <boxGeometry args={[w, h, d]} />}
        <meshStandardMaterial key={materialKey(ghost)} color={color} roughness={0.5} {...ghostMaterial(ghost)} />
        {selected && <SelectionEdges />}
      </mesh>
      {/* a white face so small boxes read as a device, not a block */}
      {m.kind.shape === 'caixa' && (
        <mesh position={[0, 0, d / 2 + 0.001]}>
          <planeGeometry args={[w * 0.7, h * 0.7]} />
          <meshBasicMaterial color="#ffffff" {...ghostMaterial(ghost)} />
        </mesh>
      )}
      {/* plan symbol: a ring in the system's colour on the floor, readable from above */}
      <mesh position={[0, -y + 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <ringGeometry args={[0.16, 0.22, 24]} />
        <meshBasicMaterial color={color} transparent opacity={ghost ? 0.15 : 0.8} />
      </mesh>
    </group>
  )
}

function RunMesh({ element, selected, ghost, onSelect }: ElementRenderProps) {
  const baseY = useElementBaseY(element)
  const r = getMepRun(element)
  const color = MEP_SYSTEMS[r.system].color
  const { mid, quat, len } = useMemo(() => {
    const a = new THREE.Vector3(r.start[0], r.height, r.start[1])
    const b = new THREE.Vector3(r.end[0], r.endHeight, r.end[1])
    const dir = b.clone().sub(a)
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize())
    return { mid: a.add(b).multiplyScalar(0.5), quat: q, len: dir.length() }
  }, [r.start[0], r.start[1], r.end[0], r.end[1], r.height, r.endHeight])
  // Thin runs are drawn a bit thicker so they can be seen and clicked.
  const radius = Math.max(r.kind.diameter / 2, 0.02)
  return (
    <group position={[0, baseY, 0]} onClick={elementClick(element.id, onSelect, ghost)} userData={{ elementId: element.id }}>
      <mesh position={mid} quaternion={quat}>
        <cylinderGeometry args={[radius, radius, len, 12]} />
        <meshStandardMaterial key={materialKey(ghost)} color={color} roughness={0.45} {...ghostMaterial(ghost)} />
        {selected && <SelectionEdges />}
      </mesh>
    </group>
  )
}

/** "Tomada alta 2P+T 20 A (2,20 m)" → "Tomada alta": up to the first number, bracket or "com". */
function shortName(label: string) {
  const words: string[] = []
  for (const w of label.split(' ')) {
    if (/\d|\(/.test(w) || ['com', 'no', 'para', '—'].includes(w)) break
    words.push(w)
  }
  return words.join(' ') || label
}

/** "Tomada baixa 3": one after the highest number already used with this name. */
function numbered(base: string) {
  let n = 0
  for (const e of useEditorStore.getState().elements) {
    if (!e.name.startsWith(base + ' ')) continue
    const m = /^(\d+)$/.exec(e.name.slice(base.length + 1))
    if (m) n = Math.max(n, Number(m[1]))
  }
  return `${base} ${n + 1}`
}

const MEP_SHORT_LABEL: Record<MepSystemId, string> = {
  eletrica: 'elétrico', hidraulica: 'hidráulico', sanitario: 'esgoto', pluvial: 'pluvial', climatizacao: 'climatização',
  cftv: 'CFTV', incendio: 'incêndio', som: 'som', dados: 'dados', spda: 'SPDA', gas: 'gás', seguranca: 'segurança',
}

const systemOptions = MEP_SYSTEM_IDS.map((s) => ({ value: s, label: MEP_SYSTEMS[s].label }))

function placeOn(): ElementRecord['placement'] {
  return defaultPlacement(useEditorStore.getState().activeLevelId ?? '')
}

export const mepPointModule: ElementModule = {
  type: 'mepPoint',
  label: 'Ponto de instalação',
  package: 'instalacoes',
  defaultProps: { system: 'eletrica', kind: 'tomada', position: [0, 0] },
  defaultName: (i) => `Ponto ${i}`,
  create: ({ props, name, relations, placement }) => ({
    type: 'mepPoint',
    name: name ?? 'Ponto',
    transform: { ...IDENTITY_TRANSFORM },
    props: { ...mepPointModule.defaultProps, ...props },
    relations: relations ?? {},
    placement: placement ?? placeOn(),
  }),
  adjustProps: (el, patch) => {
    // Another system or kind: its own default height (unless one is given).
    if (patch.system && patch.system !== el.props.system) {
      const k = MEP_SYSTEMS[sysOf(patch.system)].points[0] as MepPointKind
      return { kind: k.id, height: k.height, ...patch }
    }
    if (patch.kind && patch.kind !== el.props.kind && patch.height == null) {
      const k = (MEP_SYSTEMS[getMepPoint(el).system].points as MepPointKind[]).find((x) => x.id === patch.kind)
      if (k) return { height: k.height, ...patch }
    }
    return patch
  },
  geometry: (el) => {
    const m = getMepPoint(el)
    const [w, , d] = SIZE[m.kind.shape]
    const [x, z] = m.position
    return { vertices: [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]] }
  },
  quantify: (el, ctx) => {
    const m = getMepPoint(el)
    const line = because(
      lineFromCatalog(ctx.catalog, mepPointCode(m.system, m.kind.id), 1, `inst_${m.system}`, el.id, el.type),
      `${el.name}: ${m.kind.label}, a ${formatNumber(m.height, 2)} m do piso`,
    )
    return compactLines([line ? { ...line, primary: true } : null])
  },
  propertiesSchema: [
    { key: 'system', label: 'Sistema', type: 'select', options: systemOptions },
    {
      key: 'kind',
      label: 'Tipo',
      type: 'select',
      options: (el) => (MEP_SYSTEMS[getMepPoint(el).system].points as MepPointKind[]).map((k) => ({ value: k.id, label: k.label })),
    },
    { key: 'height', label: 'Altura do piso', type: 'number', unit: 'm', min: -5, max: 20, step: 0.05 },
  ],
  tools: MEP_SYSTEM_IDS.flatMap((s) =>
    (MEP_SYSTEMS[s].points as MepPointKind[]).map((k): ToolDefinition => {
      const props = (at: Vec2) => ({ system: s, kind: k.id, height: k.height, position: at })
      return {
        id: mepPointToolId(s, k.id),
        label: k.label,
        icon: `mep-${s}`,
        elementType: 'mepPoint',
        preview: (at) => mepPointModule.create({ props: props(at) }),
        onPointerDown: (event) => {
          if (!acceptDrawClick(event.snapped, 200)) return
          useEditorStore.getState().addElement(mepPointModule.create({ name: numbered(shortName(k.label)), props: props(event.snapped) }))
        },
      }
    }),
  ),
  Render: memo(PointMesh),
}

export const mepRunModule: ElementModule = {
  type: 'mepRun',
  label: 'Tubulação / eletroduto',
  package: 'instalacoes',
  defaultProps: { system: 'eletrica', kind: 'eletroduto_20', start: [0, 0], end: [1, 0] },
  defaultName: (i) => `Trecho ${i}`,
  create: ({ props, name, relations, placement }) => ({
    type: 'mepRun',
    name: name ?? 'Trecho',
    transform: { ...IDENTITY_TRANSFORM },
    props: { ...mepRunModule.defaultProps, ...props },
    relations: relations ?? {},
    placement: placement ?? placeOn(),
  }),
  adjustProps: (el, patch) => {
    if (patch.system && patch.system !== el.props.system) {
      const k = MEP_SYSTEMS[sysOf(patch.system)].runs[0] as MepRunKind
      return { kind: k.id, height: k.height, endHeight: null, ...patch }
    }
    return patch
  },
  geometry: (el) => {
    const r = getMepRun(el)
    return { start: [r.start[0], r.height, r.start[1]], end: [r.end[0], r.endHeight, r.end[1]], height: r.kind.diameter, thickness: r.kind.diameter }
  },
  quantify: (el, ctx) => {
    const r = getMepRun(el)
    const vertical = Math.abs(r.endHeight - r.height) > 1e-3 ? `, subindo/descendo ${formatNumber(Math.abs(r.endHeight - r.height), 2)} m` : ''
    const line = because(
      lineFromCatalog(ctx.catalog, mepRunCode(r.system, r.kind.id), Math.round(r.length * 100) / 100, `inst_${r.system}`, el.id, el.type),
      `${el.name}: ${formatNumber(r.length, 2)} m — ${r.kind.label}${vertical}`,
    )
    return compactLines([line ? { ...line, primary: true } : null])
  },
  propertiesSchema: [
    { key: 'system', label: 'Sistema', type: 'select', options: systemOptions },
    {
      key: 'kind',
      label: 'Tipo',
      type: 'select',
      options: (el) => (MEP_SYSTEMS[getMepRun(el).system].runs as MepRunKind[]).map((k) => ({ value: k.id, label: k.label })),
    },
    { key: 'height', label: 'Altura do piso no início', type: 'number', unit: 'm', min: -5, max: 30, step: 0.05 },
    { key: 'endHeight', label: 'Altura do piso no fim (prumada: diferente do início)', type: 'number', unit: 'm', min: -5, max: 30, step: 0.05 },
  ],
  tools: MEP_SYSTEM_IDS.flatMap((s) =>
    (MEP_SYSTEMS[s].runs as MepRunKind[]).map((k): ToolDefinition => {
      const props = (start: Vec2, end: Vec2) => ({ system: s, kind: k.id, height: k.height, endHeight: k.height, start, end })
      return {
        id: mepRunToolId(s, k.id),
        label: k.label,
        icon: `mep-run-${s}`,
        elementType: 'mepRun',
        preview: (at, draft) => {
          const start = draft[draft.length - 1]
          return start ? mepRunModule.create({ props: props(start, at) }) : null
        },
        onPointerDown: (event) =>
          chainClick(event, (start, end) => {
            useEditorStore.getState().addElement(mepRunModule.create({ name: numbered(`Trecho ${MEP_SHORT_LABEL[s]}`), props: props(start, end) }))
          }),
      }
    }),
  ),
  Render: memo(RunMesh),
}
