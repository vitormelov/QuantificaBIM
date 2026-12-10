import { memo } from 'react'
import { Line, Outlines } from '@react-three/drei'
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
import { CODES, CONCRETE_COLOR, reinforcedConcreteLines, steelRateField } from '@/modules/structure/common'

export interface FootingProps {
  position: Vec2
  width: number
  length: number
  height: number
  depth: number
  steelRate: number
  color: string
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
  }
}

/** Quantities that define a footing, shared by the budget and the properties panel. */
export function footingMeasures(el: ElementRecord) {
  const f = getFootingProps(el)
  const concrete = f.width * f.length * f.height
  const excavation = (f.width + 0.4) * (f.length + 0.4) * f.depth
  const leanArea = (f.width + 0.1) * (f.length + 0.1)
  return {
    ...f,
    concrete,
    form: 2 * (f.width + f.length) * f.height,
    steel: concrete * f.steelRate,
    excavation,
    leanArea,
    backfill: Math.max(0, excavation - concrete - leanArea * 0.05),
  }
}

function FootingMesh({ element, selected, ghost, onSelect }: ElementRenderProps) {
  const baseY = useElementBaseY(element)
  const f = getFootingProps(element)
  const [x, z] = f.position
  const hw = f.width / 2
  const hl = f.length / 2
  const groundY = baseY + 0.012
  return (
    <group>
      <mesh
        position={[x, baseY - f.depth + f.height / 2, z]}
        onClick={elementClick(element.id, onSelect, ghost)}
        userData={{ elementId: element.id }}
      >
        <boxGeometry args={[f.width, f.height, f.length]} />
        <meshStandardMaterial key={materialKey(ghost)} color={f.color} roughness={0.9} {...ghostMaterial(ghost)} />
        {selected && <Outlines thickness={2.5} color={SELECTION_COLOR} />}
      </mesh>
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
    const m = footingMeasures(el)
    return compactLines(
      reinforcedConcreteLines(ctx, el, 'fundação', m.concrete, { code: CODES.formFoundation, area: m.form }, m.steelRate),
    )
  },
  propertiesSchema: [
    { key: 'width', label: 'Largura B (eixo X)', type: 'number', unit: 'm', min: 0.4, max: 5, step: 0.05 },
    { key: 'length', label: 'Comprimento L (eixo Y)', type: 'number', unit: 'm', min: 0.4, max: 5, step: 0.05 },
    { key: 'height', label: 'Altura h', type: 'number', unit: 'm', min: 0.2, max: 1.5, step: 0.05 },
    { key: 'depth', label: 'Profundidade do fundo', type: 'number', unit: 'm', min: 0.5, max: 5, step: 0.1 },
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
        useEditorStore.getState().addElement(
          footingModule.create({
            name: footingModule.defaultName(nextIndex('footing')),
            props: { position: event.snapped },
          }),
        )
      },
    },
  ],
  Render: memo(FootingMesh),
}
