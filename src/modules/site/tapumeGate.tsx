import { memo } from 'react'
import { Html } from '@react-three/drei'
import type { ElementModule, ElementRenderProps } from '@/engine/types'
import { because, compactLines, lineFromCatalog } from '@/engine/quantify'
import { IDENTITY_TRANSFORM } from '@/types'
import type { ElementRecord, Vec2 } from '@/types'
import { useEditorStore } from '@/store/editorStore'
import { wallYaw } from '@/geometry/wall'
import { useElementBaseY } from '@/hooks/useElementBaseY'
import { acceptDrawClick } from '@/utils/drawGuard'
import { elementClick, ghostMaterial, materialKey, SelectionEdges } from '@/modules/shared'
import { formatNumber } from '@/utils/format'
import { getTapumeProps, openingOnTapume } from '@/modules/site/tapume'

/*
 * Portão e porta do tapume: placed on a tapume stretch, they open a gap in it (the
 * tapume is billed without that width) and are billed one by one.
 */

export const OPENING_KINDS = {
  portao: { label: 'Portão', width: 4, code: '01.002.010' },
  porta: { label: 'Porta', width: 1, code: '01.002.011' },
} as const
export type OpeningKind = keyof typeof OPENING_KINDS

/** Farthest a click may be from the tapume to land on it, m */
const REACH = 2

const pointAt = (a: Vec2, b: Vec2, len: number, d: number): Vec2 => [
  a[0] + ((b[0] - a[0]) * d) / len,
  a[1] + ((b[1] - a[1]) * d) / len,
]

/** The tapume stretch closest to `p` (within REACH), with the distance along it. */
function nearestTapume(p: Vec2) {
  const store = useEditorStore.getState()
  let best: { tapume: ElementRecord; along: number; dist: number } | null = null
  for (const t of store.elements) {
    if (t.type !== 'tapume') continue
    const { start: a, end: b, length } = getTapumeProps(t)
    if (length < 0.1) continue
    const dx = (b[0] - a[0]) / length
    const dz = (b[1] - a[1]) / length
    const along = Math.min(Math.max((p[0] - a[0]) * dx + (p[1] - a[1]) * dz, 0), length)
    const q = pointAt(a, b, length, along)
    const dist = Math.hypot(p[0] - q[0], p[1] - q[1])
    if (dist <= REACH && (!best || dist < best.dist)) best = { tapume: t, along, dist }
  }
  return best
}

function placeOpening(kind: OpeningKind, p: Vec2) {
  const store = useEditorStore.getState()
  const hit = nearestTapume(p)
  if (!hit) {
    store.notify(`Clique em cima de um tapume para pôr ${kind === 'porta' ? 'a porta' : 'o portão'} (desenhe o tapume antes)`)
    return
  }
  const same = store.elements.filter((e) => e.type === 'tapumeOpening' && e.props.kind === kind).length
  const label = OPENING_KINDS[kind].label
  store.addElement(
    tapumeOpeningModule.create({
      name: same === 0 ? label : `${label} ${same + 1}`,
      props: { kind, side: 0, at: Number(hit.along.toFixed(2)), width: OPENING_KINDS[kind].width },
      relations: { hostId: hit.tapume.id },
      placement: { ...hit.tapume.placement },
    }),
  )
}

const openingTool = (kind: OpeningKind) => ({
  id: `tapume.${kind}`,
  label: OPENING_KINDS[kind].label,
  icon: `tapume-${kind}`,
  elementType: 'tapumeOpening',
  onPointerDown: (event: { snapped: Vec2 }) => {
    if (!acceptDrawClick(event.snapped, 250)) return
    placeOpening(kind, event.snapped)
  },
})

const FRAME = '#5b4630'
const LEAF = '#9a7445'

function OpeningMesh({ element, selected, ghost, onSelect }: ElementRenderProps) {
  const host = useEditorStore((s) => s.elements.find((e) => e.id === element.relations.hostId))
  const baseY = useElementBaseY(element)
  if (!host || host.type !== 'tapume') return null
  const span = openingOnTapume(element, host)
  if (!span) return null
  const height = span.height
  const mid = pointAt(span.a, span.b, span.length, span.at)
  const yaw = wallYaw(span.a, span.b)
  const porta = span.kind === 'porta'
  // Leaves: two for the portão, one for the porta (door height, tapume above it).
  const leafH = porta ? Math.min(2.1, height) : height - 0.05
  const leaves = porta ? 1 : 2
  const leafW = (span.width - 0.1) / leaves
  const mat = (color: string) => (
    <meshStandardMaterial key={materialKey(ghost)} color={color} roughness={0.85} {...ghostMaterial(ghost)} />
  )
  return (
    <group
      position={[mid[0], baseY, mid[1]]}
      rotation={[0, yaw, 0]}
      onClick={elementClick(element.id, onSelect, ghost)}
      userData={{ elementId: element.id }}
    >
      {/* soleira: what shows in plan (the tapume itself is a thin line from above) */}
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[0.35, 0.04, span.width]} />
        {mat(porta ? '#0e7490' : '#b45309')}
        {selected && <SelectionEdges />}
      </mesh>
      {/* posts */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, height / 2, (s * (span.width - 0.05)) / 2]}>
          <boxGeometry args={[0.08, height, 0.05]} />
          {mat(FRAME)}
        </mesh>
      ))}
      {/* leaves */}
      {Array.from({ length: leaves }, (_, i) => (
        <mesh key={i} position={[0, leafH / 2 + 0.02, -span.width / 2 + 0.05 + leafW * (i + 0.5)]}>
          <boxGeometry args={[0.04, leafH - 0.04, leafW - 0.02]} />
          {mat(LEAF)}
          {selected && <SelectionEdges />}
        </mesh>
      ))}
      {/* diagonal brace on each leaf, so it reads as a gate from far away */}
      {Array.from({ length: leaves }, (_, i) => (
        <mesh
          key={`d${i}`}
          position={[0.025, leafH / 2 + 0.02, -span.width / 2 + 0.05 + leafW * (i + 0.5)]}
          rotation={[Math.atan2(leafH - 0.1, leafW - 0.1) * (i % 2 ? -1 : 1), 0, 0]}
        >
          <boxGeometry args={[0.01, 0.08, Math.hypot(leafH - 0.1, leafW - 0.1)]} />
          {mat(FRAME)}
        </mesh>
      ))}
      {/* tapume over the porta */}
      {porta && height - leafH > 0.05 && (
        <mesh position={[0, (leafH + height) / 2, 0]}>
          <boxGeometry args={[0.03, height - leafH, span.width - 0.1]} />
          <meshStandardMaterial color="#c9a66b" transparent opacity={ghost ? 0.15 : 0.45} depthWrite={false} roughness={0.9} />
        </mesh>
      )}
      {!ghost && (
        <Html position={[0, height + 0.3, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded bg-white/85 px-1 text-[10px] font-medium text-slate-700 shadow-sm">
            {element.name} · {formatNumber(span.width)} m
          </div>
        </Html>
      )}
    </group>
  )
}

export const tapumeOpeningModule: ElementModule = {
  type: 'tapumeOpening',
  label: 'Portão / porta do tapume',
  package: 'terreno',
  defaultProps: { kind: 'portao', side: 0, at: 0, width: 4 },
  stickyProps: [],
  defaultName: () => 'Portão',
  create: ({ props, name, relations, placement }) => ({
    type: 'tapumeOpening',
    name: name ?? 'Portão',
    transform: { ...IDENTITY_TRANSFORM },
    props: { ...tapumeOpeningModule.defaultProps, ...props },
    relations: relations ?? {},
    placement: placement ?? { levelId: '', offset: 0 },
  }),
  adjustProps: (el, patch) => {
    // Portão ↔ porta: take the usual width too.
    const kind = patch.kind as OpeningKind | undefined
    if (!kind || kind === el.props.kind || !(kind in OPENING_KINDS)) return patch
    return { width: OPENING_KINDS[kind].width, ...patch }
  },
  geometry: (el) => {
    const host = useEditorStore.getState().elements.find((e) => e.id === el.relations.hostId)
    const span = host?.type === 'tapume' ? openingOnTapume(el, host) : null
    if (!span) return { vertices: [] }
    const { a, b, length } = span
    return { vertices: [pointAt(a, b, length, span.from), pointAt(a, b, length, span.to)] }
  },
  quantify: (el, ctx) => {
    const kind: OpeningKind = el.props.kind === 'porta' ? 'porta' : 'portao'
    const k = OPENING_KINDS[kind]
    const width = Number(el.props.width ?? k.width)
    const host = ctx.elements.find((e) => e.id === el.relations.hostId)
    const line = lineFromCatalog(ctx.catalog, k.code, 1, 'preliminares', el.id, el.type)
    return compactLines([
      line
        ? {
            ...because(line, `${k.label.toLowerCase()} de ${formatNumber(width)} m no ${host?.name ?? 'tapume'}`)!,
            primary: true,
          }
        : null,
    ])
  },
  propertiesSchema: [
    {
      key: 'kind',
      label: 'Tipo',
      type: 'select',
      options: [
        { value: 'portao', label: 'Portão (pessoas, materiais e caminhões)' },
        { value: 'porta', label: 'Porta (só pedestres)' },
      ],
    },
    { key: 'width', label: 'Largura do vão', type: 'number', unit: 'm', min: 0.6, max: 12, step: 0.1 },
    { key: 'at', label: 'Posição no tapume (do início do trecho ao meio)', type: 'number', unit: 'm', min: 0, max: 500, step: 0.1 },
  ],
  tools: [openingTool('portao'), openingTool('porta')],
  Render: memo(OpeningMesh),
}
