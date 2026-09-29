import { memo } from 'react'
import { Outlines } from '@react-three/drei'
import type { ElementModule, ElementRenderProps } from '@/engine/types'
import { compactLines } from '@/engine/quantify'
import { IDENTITY_TRANSFORM } from '@/types'
import type { ElementRecord, Vec2 } from '@/types'
import { useEditorStore } from '@/store/editorStore'
import { wallCenter, wallLength, wallYaw } from '@/geometry/wall'
import { defaultPlacement } from '@/utils/levels'
import { elementClick, ghostMaterial, materialKey, SELECTION_COLOR } from '@/modules/shared'
import { chainClick, nextIndex } from '@/modules/drawing'
import {
  CODES,
  CONCRETE_COLOR,
  reinforcedConcreteLines,
  steelRateField,
  useLevelTop,
} from '@/modules/structure/common'

export interface BeamProps {
  start: Vec2
  end: Vec2
  width: number
  height: number
  steelRate: number
  color: string
}

export function getBeamProps(el: ElementRecord): BeamProps {
  const p = el.props
  return {
    start: (p.start as Vec2) ?? [0, 0],
    end: (p.end as Vec2) ?? [1, 0],
    width: Number(p.width ?? 0.15),
    height: Number(p.height ?? 0.4),
    steelRate: Number(p.steelRate ?? 95),
    color: String(p.color ?? CONCRETE_COLOR),
  }
}

export function beamMeasures(el: ElementRecord) {
  const b = getBeamProps(el)
  const length = wallLength(b.start, b.end)
  const concrete = b.width * b.height * length
  return {
    ...b,
    length,
    concrete,
    // Bottom + two sides
    form: (b.width + 2 * b.height) * length,
    steel: concrete * b.steelRate,
  }
}

function BeamMesh({ element, selected, ghost, onSelect }: ElementRenderProps) {
  // Beams hang from the top of the story (under the slab above).
  const top = useLevelTop(element)
  const b = getBeamProps(element)
  const length = wallLength(b.start, b.end)
  if (length < 0.01) return null
  const center = wallCenter(b.start, b.end)
  return (
    <mesh
      position={[center[0], top - b.height / 2, center[2]]}
      rotation={[0, wallYaw(b.start, b.end), 0]}
      onClick={elementClick(element.id, onSelect, ghost)}
      userData={{ elementId: element.id }}
    >
      <boxGeometry args={[b.width, b.height, length]} />
      <meshStandardMaterial key={materialKey(ghost)} color={b.color} roughness={0.85} {...ghostMaterial(ghost)} />
      {selected && <Outlines thickness={2.5} color={SELECTION_COLOR} />}
    </mesh>
  )
}

export const beamModule: ElementModule = {
  type: 'beam',
  label: 'Viga',
  package: 'estrutural',
  defaultProps: {
    start: [0, 0],
    end: [1, 0],
    width: 0.15,
    height: 0.4,
    steelRate: 95,
    color: CONCRETE_COLOR,
  },
  defaultName: (i) => `V${i}`,
  create: ({ props, name, relations, placement }) => ({
    type: 'beam',
    name: name ?? 'Viga',
    transform: { ...IDENTITY_TRANSFORM },
    props: { ...beamModule.defaultProps, ...props },
    relations: relations ?? {},
    placement: placement ?? defaultPlacement(''),
  }),
  geometry: (el) => {
    const b = getBeamProps(el)
    return {
      start: [b.start[0], 0, b.start[1]],
      end: [b.end[0], 0, b.end[1]],
      height: b.height,
      thickness: b.width,
    }
  },
  quantify: (el, ctx) => {
    const m = beamMeasures(el)
    return compactLines(
      reinforcedConcreteLines(ctx, el, 'viga', m.concrete, { code: CODES.formFrame, area: m.form }, m.steelRate),
    )
  },
  propertiesSchema: [
    { key: 'width', label: 'Largura b', type: 'number', unit: 'm', min: 0.12, max: 0.6, step: 0.01 },
    { key: 'height', label: 'Altura h', type: 'number', unit: 'm', min: 0.2, max: 1.5, step: 0.05 },
    steelRateField(95),
    { key: 'color', label: 'Cor', type: 'color' },
  ],
  tools: [
    {
      id: 'beam.draw',
      label: 'Viga',
      icon: 'beam',
      elementType: 'beam',
      onPointerDown: (event) =>
        chainClick(event, (start, end) => {
          useEditorStore.getState().addElement(
            beamModule.create({ name: beamModule.defaultName(nextIndex('beam')), props: { start, end } }),
          )
        }),
    },
  ],
  Render: memo(BeamMesh),
}
