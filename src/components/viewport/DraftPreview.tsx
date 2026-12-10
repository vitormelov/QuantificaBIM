import { Html, Line } from '@react-three/drei'
import { useEditorStore } from '@/store/editorStore'
import { distance2, rectangleFromCorners } from '@/geometry/polygon'
import { formatNumber } from '@/utils/format'
import type { Vec2 } from '@/types'

const noRaycast = () => null
const ACCENT = '#2563eb'
const POLYGON_TOOLS = new Set(['floor.draw', 'slab.draw', 'site.draw'])
const CHAIN_TOOLS = new Set(['floor.draw', 'slab.draw', 'site.draw', 'wall.draw', 'beam.draw'])

function DimLabel({ at, text }: { at: [number, number, number]; text: string }) {
  return (
    <Html position={at} center zIndexRange={[15, 0]} style={{ pointerEvents: 'none' }}>
      <div className="whitespace-nowrap rounded-md bg-[var(--color-text)] px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-white shadow">
        {text}
      </div>
    </Html>
  )
}

function mid(a: Vec2, b: Vec2, y: number): [number, number, number] {
  return [(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2]
}

export function DraftPreview() {
  const draftVertices = useEditorStore((s) => s.draftVertices)
  const measurePoints = useEditorStore((s) => s.measurePoints)
  const snapCursor = useEditorStore((s) => s.snapCursor)
  const snapKind = useEditorStore((s) => s.snapKind)
  const activeToolId = useEditorStore((s) => s.activeToolId)
  const levels = useEditorStore((s) => s.levels)
  const activeLevelId = useEditorStore((s) => s.activeLevelId)
  const baseY =
    levels.find((l) => l.id === activeLevelId)?.elevation ?? levels[0]?.elevation ?? 0

  const lastDraft = draftVertices[draftVertices.length - 1]
  const lastMeasure = measurePoints.length === 1 ? measurePoints[0] : null
  const rubberFrom =
    activeToolId === 'measure'
      ? lastMeasure
      : CHAIN_TOOLS.has(activeToolId)
        ? lastDraft
        : null

  const roomCorner = activeToolId === 'room.draw' || activeToolId === 'site.rect' ? draftVertices[0] : undefined
  const roomRect = roomCorner && snapCursor ? rectangleFromCorners(roomCorner, snapCursor) : null

  return (
    <group position={[0, baseY, 0]}>
      {draftVertices.map((v, i) => (
        <mesh key={`d-${i}`} position={[v[0], 0.05, v[1]]} raycast={noRaycast}>
          <sphereGeometry args={[0.08, 16, 16]} />
          <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={0.2} />
        </mesh>
      ))}

      {/* Walls already exist along the chain, so only the floor outline needs a polyline. */}
      {POLYGON_TOOLS.has(activeToolId) && draftVertices.length >= 2 && (
        <Line
          points={draftVertices.map((v) => [v[0], 0.04, v[1]] as [number, number, number])}
          color={ACCENT}
          lineWidth={2}
          raycast={noRaycast}
        />
      )}

      {POLYGON_TOOLS.has(activeToolId) && draftVertices.length >= 3 && (
        <Line
          points={[
            [lastDraft[0], 0.04, lastDraft[1]],
            [draftVertices[0][0], 0.04, draftVertices[0][1]],
          ]}
          color="#93c5fd"
          lineWidth={1}
          dashed
          dashSize={0.15}
          gapSize={0.1}
          raycast={noRaycast}
        />
      )}

      {roomRect && (
        <>
          <Line
            points={[...roomRect, roomRect[0]].map((v) => [v[0], 0.04, v[1]] as [number, number, number])}
            color={ACCENT}
            lineWidth={2}
            raycast={noRaycast}
          />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[...mid(roomRect[0], roomRect[2], 0.03)]} raycast={noRaycast}>
            <planeGeometry
              args={[
                Math.abs(roomRect[2][0] - roomRect[0][0]),
                Math.abs(roomRect[2][1] - roomRect[0][1]),
              ]}
            />
            <meshBasicMaterial color={ACCENT} transparent opacity={0.08} depthWrite={false} />
          </mesh>
          <DimLabel
            at={mid(roomRect[0], roomRect[1], 0.1)}
            text={`${formatNumber(distance2(roomRect[0], roomRect[1]))} m`}
          />
          <DimLabel
            at={mid(roomRect[1], roomRect[2], 0.1)}
            text={`${formatNumber(distance2(roomRect[1], roomRect[2]))} m`}
          />
        </>
      )}

      {measurePoints.map((v, i) => (
        <mesh key={`m-${i}`} position={[v[0], 0.06, v[1]]} raycast={noRaycast}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshStandardMaterial color="#ea580c" />
        </mesh>
      ))}

      {measurePoints.length === 2 && (
        <>
          <Line
            points={[
              [measurePoints[0][0], 0.05, measurePoints[0][1]],
              [measurePoints[1][0], 0.05, measurePoints[1][1]],
            ]}
            color="#ea580c"
            lineWidth={2}
            raycast={noRaycast}
          />
          <DimLabel
            at={mid(measurePoints[0], measurePoints[1], 0.15)}
            text={`${formatNumber(distance2(measurePoints[0], measurePoints[1]))} m`}
          />
        </>
      )}

      {snapCursor && (
        <group position={[snapCursor[0], 0.04, snapCursor[1]]}>
          {snapKind !== 'grid' ? (
            <mesh rotation={[-Math.PI / 2, 0, Math.PI / 4]} raycast={noRaycast}>
              <ringGeometry args={[0.16, 0.22, 4]} />
              <meshBasicMaterial color={snapKind === 'vertex' ? '#16a34a' : '#d97706'} side={2} />
            </mesh>
          ) : (
            <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
              <ringGeometry args={[0.12, 0.18, 24]} />
              <meshBasicMaterial color={ACCENT} transparent opacity={0.95} side={2} />
            </mesh>
          )}
          <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <circleGeometry args={[0.05, 16]} />
            <meshBasicMaterial
              color={snapKind === 'vertex' ? '#16a34a' : snapKind === 'edge' ? '#d97706' : ACCENT}
            />
          </mesh>
          <Line
            points={[
              [-0.22, 0.001, 0],
              [0.22, 0.001, 0],
            ]}
            color={ACCENT}
            lineWidth={1.5}
            raycast={noRaycast}
          />
          <Line
            points={[
              [0, 0.001, -0.22],
              [0, 0.001, 0.22],
            ]}
            color={ACCENT}
            lineWidth={1.5}
            raycast={noRaycast}
          />
        </group>
      )}

      {rubberFrom && snapCursor && (
        <>
          <Line
            points={[
              [rubberFrom[0], 0.04, rubberFrom[1]],
              [snapCursor[0], 0.04, snapCursor[1]],
            ]}
            color="#60a5fa"
            lineWidth={1.5}
            dashed
            dashSize={0.12}
            gapSize={0.08}
            raycast={noRaycast}
          />
          {distance2(rubberFrom, snapCursor) > 0.05 && (
            <DimLabel
              at={mid(rubberFrom, snapCursor, 0.15)}
              text={`${formatNumber(distance2(rubberFrom, snapCursor))} m`}
            />
          )}
        </>
      )}
    </group>
  )
}
