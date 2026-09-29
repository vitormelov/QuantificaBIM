import { Line } from '@react-three/drei'
import { useEditorStore } from '@/store/editorStore'

const noRaycast = () => null

export function DraftPreview() {
  const draftVertices = useEditorStore((s) => s.draftVertices)
  const measurePoints = useEditorStore((s) => s.measurePoints)
  const snapCursor = useEditorStore((s) => s.snapCursor)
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
      : activeToolId === 'floor.draw' || activeToolId === 'wall.draw'
        ? lastDraft
        : null

  return (
    <group position={[0, baseY, 0]}>
      {draftVertices.map((v, i) => (
        <mesh key={`d-${i}`} position={[v[0], 0.05, v[1]]} raycast={noRaycast}>
          <sphereGeometry args={[0.08, 16, 16]} />
          <meshStandardMaterial color="#2563eb" emissive="#2563eb" emissiveIntensity={0.2} />
        </mesh>
      ))}

      {draftVertices.length >= 2 && (
        <Line
          points={draftVertices.map((v) => [v[0], 0.04, v[1]] as [number, number, number])}
          color="#2563eb"
          lineWidth={2}
          raycast={noRaycast}
        />
      )}

      {activeToolId === 'floor.draw' && draftVertices.length >= 3 && (
        <Line
          points={[
            [
              draftVertices[draftVertices.length - 1][0],
              0.04,
              draftVertices[draftVertices.length - 1][1],
            ],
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

      {measurePoints.map((v, i) => (
        <mesh key={`m-${i}`} position={[v[0], 0.06, v[1]]} raycast={noRaycast}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshStandardMaterial color="#ea580c" />
        </mesh>
      ))}

      {measurePoints.length === 2 && (
        <Line
          points={[
            [measurePoints[0][0], 0.05, measurePoints[0][1]],
            [measurePoints[1][0], 0.05, measurePoints[1][1]],
          ]}
          color="#ea580c"
          lineWidth={2}
          raycast={noRaycast}
        />
      )}

      {snapCursor && (
        <group position={[snapCursor[0], 0.04, snapCursor[1]]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <ringGeometry args={[0.12, 0.18, 24]} />
            <meshBasicMaterial color="#2563eb" transparent opacity={0.95} side={2} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <circleGeometry args={[0.05, 16]} />
            <meshBasicMaterial color="#2563eb" />
          </mesh>
          <Line
            points={[
              [-0.22, 0.001, 0],
              [0.22, 0.001, 0],
            ]}
            color="#2563eb"
            lineWidth={1.5}
            raycast={noRaycast}
          />
          <Line
            points={[
              [0, 0.001, -0.22],
              [0, 0.001, 0.22],
            ]}
            color="#2563eb"
            lineWidth={1.5}
            raycast={noRaycast}
          />
        </group>
      )}

      {rubberFrom && snapCursor && (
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
      )}
    </group>
  )
}
