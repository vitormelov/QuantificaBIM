import { memo, useMemo } from 'react'
import { Line, Outlines } from '@react-three/drei'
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
import { nextIndex, polygonClick } from '@/modules/drawing'

/** Width discounted from the tapume for each gate, m */
export const GATE_WIDTH = 4

export interface SiteProps {
  vertices: Vec2[]
  tapumeHeight: number
  gates: number
  color: string
}

export function getSiteProps(el: ElementRecord): SiteProps {
  const p = el.props
  return {
    vertices: (p.vertices as Vec2[]) ?? [],
    tapumeHeight: Number(p.tapumeHeight ?? 2.2),
    gates: Math.max(0, Math.round(Number(p.gates ?? 1))),
    color: String(p.color ?? '#86efac'),
  }
}

export function siteMeasures(el: ElementRecord) {
  const s = getSiteProps(el)
  const area = polygonArea(s.vertices)
  const perimeter = polygonPerimeter(s.vertices)
  const tapumeLength = Math.max(0, perimeter - s.gates * GATE_WIDTH)
  return { ...s, area, perimeter, tapumeLength, tapumeArea: tapumeLength * s.tapumeHeight }
}

const noRaycast = () => null

function SiteMesh({ element, selected, ghost, onSelect }: ElementRenderProps) {
  const baseY = useElementBaseY(element)
  const showTapume = useEditorStore((s) => !s.budget.disabledRules.includes('tapume'))
  const { vertices, tapumeHeight, color } = getSiteProps(element)
  const edges = useMemo(
    () => vertices.map((v, i) => [v, vertices[(i + 1) % vertices.length]] as [Vec2, Vec2]),
    [vertices],
  )
  if (vertices.length < 3) return null
  const y = baseY - 0.02

  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, y - 0.005, 0]}
        onClick={elementClick(element.id, onSelect, ghost)}
        userData={{ elementId: element.id }}
      >
        <extrudeGeometry args={[createHorizontalShape(vertices), { depth: 0.005, bevelEnabled: false }]} />
        <meshBasicMaterial
          key={materialKey(ghost)}
          color={color}
          transparent
          opacity={ghost ? 0.12 : 0.3}
          depthWrite={false}
        />
        {selected && <Outlines thickness={2.5} color={SELECTION_COLOR} />}
      </mesh>
      <Line
        points={[...vertices, vertices[0]].map((v) => [v[0], y + 0.01, v[1]] as [number, number, number])}
        color="#15803d"
        lineWidth={2}
        dashed
        dashSize={0.4}
        gapSize={0.2}
        raycast={noRaycast}
      />
      {/* Tapume: translucent so the building inside stays visible; never blocks clicks. */}
      {showTapume &&
        edges.map(([a, b], i) => {
          const length = distance2(a, b)
          if (length < 0.05) return null
          const c = wallCenter(a, b)
          return (
            <mesh
              key={i}
              position={[c[0], baseY + tapumeHeight / 2, c[2]]}
              rotation={[0, wallYaw(a, b), 0]}
              raycast={noRaycast}
            >
              <boxGeometry args={[0.03, tapumeHeight, length]} />
              <meshStandardMaterial
                color="#c9a66b"
                transparent
                opacity={ghost ? 0.15 : 0.45}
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
