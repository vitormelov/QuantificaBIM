import { memo } from 'react'
import type { ElementModule, ElementRenderProps } from '@/engine/types'
import { IDENTITY_TRANSFORM } from '@/types'
import type { ElementRecord, Vec2 } from '@/types'
import { useEditorStore } from '@/store/editorStore'
import { rectangleFromCorners } from '@/geometry/polygon'
import { useElementBaseY } from '@/hooks/useElementBaseY'
import { acceptDrawClick } from '@/utils/drawGuard'
import { elementClick, ghostMaterial, materialKey, SelectionEdges } from '@/modules/shared'
import { stickyProps } from '@/modules/sticky'
import { registry } from '@/engine/registry'

/*
 * Vagas de carro, moto e bicicleta: placed one by one (inside the estacionamento, or
 * anywhere). They are only the layout — the floor is billed by the estacionamento.
 */

export const SPOT_KINDS = {
  carro: { label: 'Vaga de carro', width: 2.5, depth: 5, color: '#3b82f6' },
  moto: { label: 'Vaga de moto', width: 1, depth: 2.2, color: '#f59e0b' },
  bicicleta: { label: 'Vaga de bicicleta', width: 0.7, depth: 1.9, color: '#10b981' },
} as const
export type SpotKind = keyof typeof SPOT_KINDS

const groundLevelId = () => useEditorStore.getState().levels.find((l) => l.index === 0)?.id ?? ''
const noRaycast = () => null

export function getSpotProps(el: ElementRecord) {
  const p = el.props
  const kind: SpotKind = (p.kind as SpotKind) in SPOT_KINDS ? (p.kind as SpotKind) : 'carro'
  const k = SPOT_KINDS[kind]
  const turned = p.rotation === '90'
  return {
    kind,
    position: (p.position as Vec2) ?? [0, 0],
    turned,
    width: k.width,
    depth: k.depth,
    sx: turned ? k.depth : k.width,
    sz: turned ? k.width : k.depth,
  }
}

/** Vagas by kind, e.g. for the estacionamento's label. */
export function spotCounts(elements: ElementRecord[], inside?: (p: Vec2) => boolean) {
  const n = { carro: 0, moto: 0, bicicleta: 0 }
  for (const e of elements) {
    if (e.type !== 'parkingSpot') continue
    const s = getSpotProps(e)
    if (inside && !inside(s.position)) continue
    n[s.kind]++
  }
  return n
}

function SpotMesh({ element, selected, ghost, onSelect }: ElementRenderProps) {
  const baseY = useElementBaseY(element)
  const s = getSpotProps(element)
  const [x, z] = s.position
  const w = s.width
  const d = s.depth
  const color = SPOT_KINDS[s.kind].color
  const line = (pos: [number, number, number], size: [number, number, number], key: string) => (
    <mesh key={key} position={pos} raycast={noRaycast}>
      <boxGeometry args={size} />
      <meshBasicMaterial color="#ffffff" />
    </mesh>
  )
  return (
    <group
      position={[x, baseY + 0.09, z]}
      rotation={[0, s.turned ? Math.PI / 2 : 0, 0]}
      onClick={elementClick(element.id, onSelect, ghost)}
      userData={{ elementId: element.id }}
    >
      {/* faint fill (also what is clicked) */}
      <mesh position={[0, 0.004, 0]}>
        <boxGeometry args={[w, 0.008, d]} />
        <meshBasicMaterial key={materialKey(ghost)} color={color} transparent opacity={ghost ? 0.08 : selected ? 0.4 : 0.18} depthWrite={false} />
        {selected && <SelectionEdges />}
      </mesh>
      {/* painted lines: both sides and the back, open at the front */}
      {!ghost && (
        <>
          {line([-w / 2, 0.01, 0], [0.08, 0.01, d], 'l')}
          {line([w / 2, 0.01, 0], [0.08, 0.01, d], 'r')}
          {line([0, 0.01, -d / 2], [w, 0.01, 0.08], 'b')}
        </>
      )}
      {/* the vehicle, so the layout reads in plan and in 3D */}
      {s.kind === 'carro' && (
        <group>
          <mesh position={[0, 0.4, 0.1]} raycast={noRaycast}>
            <boxGeometry args={[1.75, 0.6, 4.1]} />
            <meshStandardMaterial key={materialKey(ghost)} color={color} roughness={0.4} metalness={0.3} {...ghostMaterial(ghost)} />
          </mesh>
          <mesh position={[0, 0.95, -0.1]} raycast={noRaycast}>
            <boxGeometry args={[1.5, 0.5, 2]} />
            <meshStandardMaterial key={materialKey(ghost)} color="#1e293b" roughness={0.3} {...ghostMaterial(ghost)} />
          </mesh>
        </group>
      )}
      {s.kind === 'moto' && (
        <mesh position={[0, 0.5, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.35, 0.8, 1.9]} />
          <meshStandardMaterial key={materialKey(ghost)} color={color} roughness={0.5} {...ghostMaterial(ghost)} />
        </mesh>
      )}
      {s.kind === 'bicicleta' &&
        [-0.55, 0.55].map((o) => (
          <mesh key={o} position={[0, 0.35, o]} rotation={[0, Math.PI / 2, 0]} raycast={noRaycast}>
            <torusGeometry args={[0.33, 0.03, 8, 24]} />
            <meshStandardMaterial key={materialKey(ghost)} color={color} {...ghostMaterial(ghost)} />
          </mesh>
        ))}
    </group>
  )
}

const cm = (n: number) => Math.round(n * 100) / 100

/**
 * A click close to a vaga of the same kind and direction lines the new one up beside it,
 * so a row of vagas is just clicks one after the other.
 */
function besideNeighbor(kind: SpotKind, turned: boolean, at: Vec2): Vec2 {
  const store = useEditorStore.getState()
  const k = SPOT_KINDS[kind]
  // along = axis of the row (the vaga's width), across = its depth
  const ax = turned ? 1 : 0
  const cx = turned ? 0 : 1
  let best: { p: Vec2; dist: number } | null = null
  for (const e of store.elements) {
    if (e.type !== 'parkingSpot') continue
    const o = getSpotProps(e)
    if (o.kind !== kind || o.turned !== turned) continue
    const dAlong = at[ax] - o.position[ax]
    const dAcross = at[cx] - o.position[cx]
    if (Math.abs(dAlong) > k.width * 1.5 || Math.abs(dAcross) > k.depth / 2) continue
    const dist = Math.hypot(dAlong, dAcross)
    if (best && dist >= best.dist) continue
    const p: Vec2 = [0, 0]
    p[ax] = o.position[ax] + (dAlong >= 0 ? 1 : -1) * k.width
    p[cx] = o.position[cx]
    best = { p, dist }
  }
  if (!best) return [cm(at[0]), cm(at[1])]
  // that place is taken already? keep the click as it is
  const taken = store.elements.some(
    (e) => e.type === 'parkingSpot' && Math.hypot((e.props.position as Vec2)[0] - best!.p[0], (e.props.position as Vec2)[1] - best!.p[1]) < 0.05,
  )
  return taken ? [cm(at[0]), cm(at[1])] : [cm(best.p[0]), cm(best.p[1])]
}

/** The estacionamento area under the point, if any. */
function parkingAt(p: Vec2): ElementRecord | undefined {
  return useEditorStore.getState().elements.find((e) => {
    if (e.type !== 'yard' || e.props.kind !== 'estacionamento') return false
    const v = registry.get('yard')?.geometry?.(e)?.vertices
    if (!v || v.length < 3) return false
    const xs = v.map((q) => q[0])
    const zs = v.map((q) => q[1])
    return p[0] >= Math.min(...xs) - 1e-6 && p[0] <= Math.max(...xs) + 1e-6 && p[1] >= Math.min(...zs) - 1e-6 && p[1] <= Math.max(...zs) + 1e-6
  })
}

function placeSpot(kind: SpotKind, click: Vec2) {
  const store = useEditorStore.getState()
  // Vagas only go on an estacionamento (and are deleted with it).
  const area = parkingAt(click)
  if (!area) {
    store.notify('As vagas só podem ser colocadas dentro de uma área de estacionamento')
    return
  }
  const same = store.elements.filter((e) => e.type === 'parkingSpot' && e.props.kind === kind).length
  const remembered = stickyProps('parkingSpot')
  let at = besideNeighbor(kind, remembered.rotation === '90', click)
  // lined up beside a neighbour but out of the area: keep the click instead
  if (parkingAt(at)?.id !== area.id) at = [cm(click[0]), cm(click[1])]
  store.addElement(
    parkingSpotModule.create({
      name: `${SPOT_KINDS[kind].label} ${same + 1}`,
      props: { rotation: remembered.rotation ?? '0', kind, position: at },
      relations: { hostId: area.id },
      placement: { levelId: groundLevelId(), offset: 0 },
    }),
  )
}

const spotTool = (kind: SpotKind, label: string) => ({
  id: `spot.${kind}`,
  label,
  icon: `spot-${kind}`,
  elementType: 'parkingSpot',
  onPointerDown: (event: { snapped: Vec2 }) => {
    if (!acceptDrawClick(event.snapped, 250)) return
    placeSpot(kind, event.snapped)
  },
})

export const parkingSpotModule: ElementModule = {
  type: 'parkingSpot',
  label: 'Vaga',
  package: 'terreno',
  defaultProps: { kind: 'carro', position: [0, 0], rotation: '0' },
  stickyProps: ['rotation'],
  defaultName: () => 'Vaga',
  create: ({ props, name, relations, placement }) => ({
    type: 'parkingSpot',
    name: name ?? 'Vaga',
    transform: { ...IDENTITY_TRANSFORM },
    props: { ...parkingSpotModule.defaultProps, ...props },
    relations: relations ?? {},
    placement: placement ?? { levelId: groundLevelId(), offset: 0 },
  }),
  geometry: (el) => {
    const s = getSpotProps(el)
    const [x, z] = s.position
    return { vertices: rectangleFromCorners([x - s.sx / 2, z - s.sz / 2], [x + s.sx / 2, z + s.sz / 2]) }
  },
  // Layout only: the floor is the estacionamento's.
  quantify: () => [],
  propertiesSchema: [
    {
      key: 'kind',
      label: 'Tipo',
      type: 'select',
      options: (Object.keys(SPOT_KINDS) as SpotKind[]).map((k) => ({
        value: k,
        label: `${SPOT_KINDS[k].label} (${String(SPOT_KINDS[k].width).replace('.', ',')} × ${String(SPOT_KINDS[k].depth).replace('.', ',')} m)`,
      })),
    },
    {
      key: 'rotation',
      label: 'Orientação',
      type: 'select',
      options: [
        { value: '0', label: 'Entrada para Y (vertical na planta)' },
        { value: '90', label: 'Entrada para X (girada 90°)' },
      ],
    },
  ],
  tools: [spotTool('carro', 'Vaga carro'), spotTool('moto', 'Vaga moto'), spotTool('bicicleta', 'Vaga bicicleta')],
  Render: memo(SpotMesh),
}
