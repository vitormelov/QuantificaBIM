import { memo, useMemo } from 'react'
import { Outlines } from '@react-three/drei'
import type { ElementModule, ElementRenderProps } from '@/engine/types'
import { compactLines, lineFromCatalog, primaryLine } from '@/engine/quantify'
import { IDENTITY_TRANSFORM } from '@/types'
import type { Vec2 } from '@/types'
import {
  buildWallBoxes,
  getWallProps,
  wallCenter,
  wallEndExtensions,
  wallLength,
  wallOpeningSpans,
  wallYaw,
} from '@/geometry/wall'
import { useEditorStore } from '@/store/editorStore'
import { pointsEqual, distance2 } from '@/geometry/polygon'
import { acceptDrawClick } from '@/utils/drawGuard'
import { useElementBaseY } from '@/hooks/useElementBaseY'
import { defaultPlacement } from '@/utils/levels'
import { elementClick, ghostMaterial, materialKey, SELECTION_COLOR } from '@/modules/shared'

const MATERIAL_CODES: Record<string, string> = {
  bloco_ceramico: '04.010.001',
  bloco_concreto: '04.010.010',
  tijolo: '04.010.020',
}

/** Finish lines applied to both faces of the wall */
const FINISH_CODES: Record<string, string[]> = {
  reboco: ['04.020.001', '04.020.010', '09.002.001', '09.001.001'],
  gesso: ['04.020.020', '09.001.001'],
  aparente: ['09.003.001'],
}

function WallMesh({ element, selected, ghost, onSelect }: ElementRenderProps) {
  const baseY = useElementBaseY(element)
  const elements = useEditorStore((s) => s.elements)
  const { start, end, height, thickness, color } = getWallProps(element)
  const length = wallLength(start, end)

  const boxes = useMemo(() => {
    const [extStart, extEnd] = wallEndExtensions(element, elements)
    return buildWallBoxes(length, height, wallOpeningSpans(element, elements), extStart, extEnd)
  }, [element, elements, length, height])

  if (length < 0.01) return null

  const center = wallCenter(start, end)
  const yaw = wallYaw(start, end)

  return (
    <group
      position={[center[0], baseY, center[2]]}
      rotation={[0, yaw, 0]}
      onClick={elementClick(element.id, onSelect, ghost)}
      userData={{ elementId: element.id }}
    >
      {boxes.map((b, i) => (
        <mesh key={i} position={[0, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2]}>
          <boxGeometry args={[thickness, b.y1 - b.y0, b.z1 - b.z0]} />
          <meshStandardMaterial
            key={materialKey(ghost)}
            color={color}
            roughness={0.9}
            metalness={0}
            {...ghostMaterial(ghost)}
          />
          {selected && <Outlines thickness={2.5} color={SELECTION_COLOR} />}
        </mesh>
      ))}
    </group>
  )
}

const WallRender = memo(WallMesh)

export const wallModule: ElementModule = {
  type: 'wall',
  label: 'Parede',
  defaultProps: {
    height: 2.8,
    thickness: 0.15,
    material: 'bloco_ceramico',
    color: '#d6d3d1',
    finish: 'reboco',
    start: [0, 0],
    end: [1, 0],
  },
  defaultName: (i) => `Parede ${i}`,
  create: ({ props, name, relations, placement }) => {
    const start = (props?.start as Vec2) ?? [0, 0]
    const end = (props?.end as Vec2) ?? [1, 0]
    const center = wallCenter(start, end)
    return {
      type: 'wall',
      name: name ?? 'Parede',
      transform: {
        ...IDENTITY_TRANSFORM,
        position: center,
        rotation: [0, wallYaw(start, end), 0],
      },
      props: {
        ...wallModule.defaultProps,
        ...props,
        start,
        end,
      },
      relations: relations ?? {},
      placement: placement ?? defaultPlacement(''),
    }
  },
  geometry: (el) => {
    const w = getWallProps(el)
    return {
      start: [w.start[0], 0, w.start[1]],
      end: [w.end[0], 0, w.end[1]],
      height: w.height,
      thickness: w.thickness,
    }
  },
  quantify: (el, ctx) => {
    const w = getWallProps(el)
    const length = wallLength(w.start, w.end)
    const openings = ctx.getByHost(el.id)
    let openingArea = 0
    for (const op of openings) {
      const ow = Number(op.props.width ?? 0.8)
      const oh = Number(op.props.height ?? 2.1)
      openingArea += ow * oh
    }
    const grossArea = length * w.height
    const netArea = Math.max(0, grossArea - openingArea)
    const bothFaces = netArea * 2
    const mortarM3 = netArea * w.thickness * 0.18

    const materialCode = MATERIAL_CODES[w.material] ?? MATERIAL_CODES.bloco_ceramico
    const finishCodes = FINISH_CODES[w.finish] ?? FINISH_CODES.reboco

    return compactLines([
      primaryLine(lineFromCatalog(ctx.catalog, materialCode, netArea, 'parede', el.id, el.type)),
      lineFromCatalog(ctx.catalog, '04.030.001', mortarM3, 'parede', el.id, el.type),
      ...finishCodes.map((code) =>
        lineFromCatalog(ctx.catalog, code, bothFaces, 'parede', el.id, el.type),
      ),
    ])
  },
  propertiesSchema: [
    { key: 'height', label: 'Altura', type: 'number', unit: 'm', min: 2, max: 6, step: 0.05 },
    { key: 'thickness', label: 'Espessura', type: 'number', unit: 'm', min: 0.09, max: 0.4, step: 0.01 },
    { key: 'color', label: 'Cor', type: 'color' },
    {
      key: 'material',
      label: 'Material',
      type: 'select',
      options: [
        { value: 'bloco_ceramico', label: 'Bloco cerâmico' },
        { value: 'bloco_concreto', label: 'Bloco de concreto' },
        { value: 'tijolo', label: 'Tijolo maciço' },
      ],
    },
    {
      key: 'finish',
      label: 'Acabamento (2 faces)',
      type: 'select',
      options: [
        { value: 'reboco', label: 'Chapisco + reboco + massa + pintura' },
        { value: 'gesso', label: 'Gesso liso + pintura' },
        { value: 'aparente', label: 'Aparente (hidrofugante)' },
      ],
    },
  ],
  tools: [
    {
      id: 'wall.draw',
      label: 'Parede',
      icon: 'wall',
      elementType: 'wall',
      /** Chained drawing: each click ends one wall and starts the next. Esc finishes. */
      onPointerDown: (event) => {
        if (!acceptDrawClick(event.snapped, 150)) return

        const store = useEditorStore.getState()
        const pt = event.snapped
        const chain = store.draftVertices

        if (chain.length === 0) {
          store.setDraftVertices([pt])
          return
        }

        const start = chain[chain.length - 1]
        if (distance2(start, pt) < 0.25) return

        const count = store.elements.filter((e) => e.type === 'wall').length + 1
        store.addElement(
          wallModule.create({
            name: wallModule.defaultName(count),
            props: { start, end: pt },
          }),
        )

        // Clicking the chain's first point closes the loop and ends the chain.
        if (chain.length >= 2 && pointsEqual(pt, chain[0], 0.05)) {
          store.setDraftVertices([])
          return
        }
        store.setDraftVertices([...chain, pt])
      },
    },
  ],
  Render: WallRender,
}
