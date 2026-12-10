import { memo, useMemo, useState } from 'react'
import { useThree } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import type { ElementModule, ElementRenderProps } from '@/engine/types'
import { IDENTITY_TRANSFORM } from '@/types'
import type { ElementRecord, Vec2 } from '@/types'
import { useEditorStore } from '@/store/editorStore'
import { polygonArea, polygonPerimeter, rectangleFromCorners, distance2 } from '@/geometry/polygon'
import { createHorizontalShape } from '@/geometry/shape'
import { wallCenter, wallYaw } from '@/geometry/wall'
import { useElementBaseY } from '@/hooks/useElementBaseY'
import { defaultPlacement } from '@/utils/levels'
import { acceptDrawClick } from '@/utils/drawGuard'
import { elementClick, materialKey, SELECTION_COLOR } from '@/modules/shared'
import { formatNumber } from '@/utils/format'
import { nextIndex, polygonClick } from '@/modules/drawing'

/** Width discounted from the tapume for each gate, m */
export const GATE_WIDTH = 4

export interface SiteProps {
  vertices: Vec2[]
  tapumeHeight: number
  gates: number
  /** Indices of the sides (edge i goes from vertex i to i+1) that get no tapume */
  tapumeOff: number[]
  color: string
}

export function getSiteProps(el: ElementRecord): SiteProps {
  const p = el.props
  return {
    vertices: (p.vertices as Vec2[]) ?? [],
    tapumeHeight: Number(p.tapumeHeight ?? 2.2),
    gates: Math.max(0, Math.round(Number(p.gates ?? 1))),
    tapumeOff: Array.isArray(p.tapumeOff) ? (p.tapumeOff as number[]) : [],
    color: String(p.color ?? '#86efac'),
  }
}

/** The lot's sides, in drawing order, with whether each one gets tapume. */
export function siteSides(el: ElementRecord) {
  const { vertices, tapumeOff } = getSiteProps(el)
  return vertices.map((a, i) => {
    const b = vertices[(i + 1) % vertices.length]
    return { index: i, a, b, length: distance2(a, b), on: !tapumeOff.includes(i) }
  })
}

export function siteMeasures(el: ElementRecord) {
  const s = getSiteProps(el)
  const sides = siteSides(el)
  const area = polygonArea(s.vertices)
  const perimeter = polygonPerimeter(s.vertices)
  const sidesOn = sides.filter((sd) => sd.on)
  const tapumeSidesLength = sidesOn.reduce((a, sd) => a + sd.length, 0)
  // Gates only make sense where there is tapume.
  const gates = sidesOn.length > 0 ? s.gates : 0
  const tapumeLength = Math.max(0, tapumeSidesLength - gates * GATE_WIDTH)
  return {
    ...s,
    gates,
    area,
    perimeter,
    sideCount: sides.length,
    sidesOnCount: sidesOn.length,
    tapumeSidesLength,
    tapumeLength,
    tapumeArea: tapumeLength * s.tapumeHeight,
  }
}

/** Turns the tapume of one side on or off (one undo step). */
export function toggleTapumeSide(site: ElementRecord, index: number) {
  const store = useEditorStore.getState()
  const { tapumeOff } = getSiteProps(site)
  const turningOff = !tapumeOff.includes(index)
  const next = turningOff ? [...tapumeOff, index] : tapumeOff.filter((i) => i !== index)
  store.updateElementProps(site.id, { tapumeOff: next })
  const side = siteSides(site)[index]
  store.notify(
    `Lado ${index + 1} (${formatNumber(side?.length ?? 0)} m): tapume ${turningOff ? 'desligado' : 'ligado'}`,
  )
}

const noRaycast = () => null

function SiteMesh({ element, selected, ghost, onSelect }: ElementRenderProps) {
  const baseY = useElementBaseY(element)
  const showTapume = useEditorStore((s) => !s.budget.disabledRules.includes('tapume'))
  const gl = useThree((s) => s.gl)
  const [hovered, setHovered] = useState<number | null>(null)
  const { vertices, tapumeHeight, color } = getSiteProps(element)
  const sides = useMemo(() => siteSides(element), [element])
  if (vertices.length < 3) return null
  // Just above the invisible drawing plane at the level, so the lot itself can be clicked.
  const y = baseY + 0.003

  const canEdit = () => !ghost && useEditorStore.getState().activeToolId === 'select'

  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, y, 0]}
        onClick={elementClick(element.id, onSelect, ghost)}
        userData={{ elementId: element.id }}
      >
        <extrudeGeometry args={[createHorizontalShape(vertices), { depth: 0.004, bevelEnabled: false }]} />
        <meshBasicMaterial
          key={materialKey(ghost)}
          color={color}
          transparent
          opacity={ghost ? 0.12 : selected ? 0.45 : 0.3}
          depthWrite={false}
        />
      </mesh>
      {/* A flat lot can't use Outlines (it would fill the whole area), so selection = solid blue border. */}
      <Line
        points={[...vertices, vertices[0]].map((v) => [v[0], y + 0.01, v[1]] as [number, number, number])}
        color={selected ? SELECTION_COLOR : '#15803d'}
        lineWidth={selected ? 3 : 2}
        dashed={!selected}
        dashSize={0.4}
        gapSize={0.2}
        raycast={noRaycast}
      />
      {/* Tapume per side: click a side (Selecionar, pacote Terreno) to switch it on/off.
          Off sides stay as a faint red panel so they can be switched back on. */}
      {showTapume &&
        sides.map((side) => {
          if (side.length < 0.05) return null
          if (!side.on && ghost) return null
          const c = wallCenter(side.a, side.b)
          const hot = hovered === side.index
          return (
            <mesh
              key={side.index}
              position={[c[0], baseY + tapumeHeight / 2, c[2]]}
              rotation={[0, wallYaw(side.a, side.b), 0]}
              raycast={ghost ? noRaycast : undefined}
              onClick={(e) => {
                if (!canEdit()) return
                e.stopPropagation()
                onSelect(element.id, [e.point.x, e.point.y, e.point.z], e.nativeEvent)
                toggleTapumeSide(element, side.index)
              }}
              onPointerOver={(e) => {
                if (!canEdit()) return
                e.stopPropagation()
                setHovered(side.index)
                gl.domElement.style.cursor = 'pointer'
              }}
              onPointerOut={() => {
                setHovered((h) => (h === side.index ? null : h))
                gl.domElement.style.cursor = ''
              }}
            >
              <boxGeometry args={[side.on ? 0.03 : 0.02, tapumeHeight, side.length]} />
              <meshStandardMaterial
                color={side.on ? (hot ? '#a87f3d' : '#c9a66b') : hot ? '#f87171' : '#fca5a5'}
                transparent
                opacity={ghost ? 0.15 : side.on ? (hot ? 0.75 : 0.45) : hot ? 0.45 : 0.18}
                depthWrite={false}
                roughness={0.9}
              />
            </mesh>
          )
        })}
    </group>
  )
}

function createSite(vertices: Vec2[]) {
  useEditorStore.getState().addElement(
    siteModule.create({
      name: siteModule.defaultName(nextIndex('site')),
      props: { vertices },
      // The lot is always on the ground level.
      placement: { levelId: useEditorStore.getState().levels.find((l) => l.index === 0)?.id ?? '', offset: 0 },
    }),
  )
}

export const siteModule: ElementModule = {
  type: 'site',
  label: 'Terreno',
  package: 'terreno',
  defaultProps: {
    vertices: [],
    tapumeHeight: 2.2,
    gates: 1,
    color: '#86efac',
  },
  defaultName: (i) => (i === 1 ? 'Terreno' : `Terreno ${i}`),
  create: ({ props, name, relations, placement }) => ({
    type: 'site',
    name: name ?? 'Terreno',
    transform: { ...IDENTITY_TRANSFORM },
    props: { ...siteModule.defaultProps, ...props },
    relations: relations ?? {},
    placement: placement ?? defaultPlacement(''),
  }),
  geometry: (el) => ({ vertices: getSiteProps(el).vertices }),
  // The lot itself costs nothing: limpeza, tapume, placa, ligações and locação are deduced by rules.
  quantify: () => [],
  propertiesSchema: [
    { key: 'tapumeHeight', label: 'Altura do tapume', type: 'number', unit: 'm', min: 1.8, max: 3, step: 0.1 },
    { key: 'gates', label: 'Portões no tapume (4m cada)', type: 'number', min: 0, max: 6, step: 1 },
    { key: 'color', label: 'Cor', type: 'color' },
  ],
  tools: [
    {
      id: 'site.rect',
      label: 'Terreno',
      icon: 'site',
      elementType: 'site',
      onPointerDown: (event) => {
        if (!acceptDrawClick(event.snapped, 150)) return
        const store = useEditorStore.getState()
        const first = store.draftVertices[0]
        if (!first) {
          store.setDraftVertices([event.snapped])
          return
        }
        store.setDraftVertices([])
        const corners = rectangleFromCorners(first, event.snapped)
        if (polygonArea(corners) < 1) {
          store.notify('Terreno pequeno demais')
          return
        }
        createSite(corners)
      },
    },
    {
      id: 'site.draw',
      label: 'Terreno irregular',
      icon: 'site-poly',
      elementType: 'site',
      onPointerDown: (event) => polygonClick(event, 'do terreno', createSite),
    },
  ],
  Render: memo(SiteMesh),
}
