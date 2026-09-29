import { useCallback, useMemo, useRef } from 'react'
import { Canvas, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { registry } from '@/engine/registry'
import { snapWorldToGrid } from '@/engine/snap'
import { useEditorStore } from '@/store/editorStore'
import { DotGrid, CameraDistanceTracker } from '@/components/viewport/DotGrid'
import { EditorCameraControls } from '@/components/viewport/EditorCameraControls'
import { DraftPreview } from '@/components/viewport/DraftPreview'
import { SnapTracker } from '@/components/viewport/SnapTracker'
import { LevelPlanes } from '@/components/viewport/LevelPlanes'
import { LevelsBar } from '@/components/layout/LevelsBar'
import type { ToolPointerEvent } from '@/engine/types'
import { formatLength } from '@/utils/format'
import type { Vec3 } from '@/types'

const DRAW_TOOLS = new Set(['floor.draw', 'wall.draw', 'measure', 'ceiling.create'])

function resolveElementId(object: THREE.Object3D): string | undefined {
  let obj: THREE.Object3D | null = object
  while (obj) {
    if (obj.userData?.elementId) return obj.userData.elementId as string
    obj = obj.parent
  }
  return undefined
}

function SceneContent() {
  const elements = useEditorStore((s) => s.elements)
  const selectedIds = useEditorStore((s) => s.selectedIds)
  const activeToolId = useEditorStore((s) => s.activeToolId)
  const cameraDistance = useEditorStore((s) => s.cameraDistance)
  const activeLevelId = useEditorStore((s) => s.activeLevelId)
  const levels = useEditorStore((s) => s.levels)
  const activeY =
    levels.find((l) => l.id === activeLevelId)?.elevation ?? levels[0]?.elevation ?? 0
  const groundRef = useRef<THREE.Mesh>(null)
  /** Block the trailing native click after a 3D click (avoids double dispatch). */
  const justHandledRef = useRef(0)

  const dispatchTool = useCallback(
    (
      world: THREE.Vector3,
      nativeEvent: PointerEvent,
      object: THREE.Object3D,
    ) => {
      if (nativeEvent.button !== 0) return
      if (nativeEvent.shiftKey) return

      const now = performance.now()
      if (now - justHandledRef.current < 50) return
      justHandledRef.current = now

      const snapped = snapWorldToGrid([world.x, world.y, world.z], cameraDistance)
      const elementId = resolveElementId(object)
      const tool = registry.getTool(activeToolId)
      const store = useEditorStore.getState()
      const event: ToolPointerEvent = {
        point: [world.x, world.y, world.z],
        snapped,
        button: 0,
        shiftKey: nativeEvent.shiftKey,
        elementId,
        nativeEvent,
      }
      const session = {
        toolId: activeToolId,
        draftVertices: store.draftVertices,
        measurePoints: store.measurePoints,
      }
      tool?.onPointerDown?.(event, session)
    },
    [activeToolId, cameraDistance],
  )

  const onGroundClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation()
      dispatchTool(e.point, e.nativeEvent as unknown as PointerEvent, e.object)
    },
    [dispatchTool],
  )

  const onElementSelect = useCallback(
    (id: string, worldPoint?: Vec3, nativeEvent?: Event) => {
      const toolId = useEditorStore.getState().activeToolId
      const tool = registry.getTool(toolId)
      const store = useEditorStore.getState()
      const el = store.elements.find((x) => x.id === id)
      if (!el) return

      const asPointer = (nativeEvent as PointerEvent | undefined) ?? undefined
      const shiftKey =
        asPointer && 'shiftKey' in asPointer ? Boolean(asPointer.shiftKey) : false
      const pointerEvent =
        asPointer ?? new PointerEvent('pointerdown', { button: 0 })

      // Drawing tools: place using the real click point (never wall/floor center)
      if (DRAW_TOOLS.has(toolId) && tool?.onPointerDown && worldPoint) {
        const now = performance.now()
        if (now - justHandledRef.current < 50) return
        justHandledRef.current = now

        const snapped = snapWorldToGrid(worldPoint, store.cameraDistance)
        tool.onPointerDown(
          {
            point: worldPoint,
            snapped,
            button: 0,
            shiftKey,
            elementId: id,
            nativeEvent: pointerEvent,
          },
          {
            toolId,
            draftVertices: store.draftVertices,
            measurePoints: store.measurePoints,
          },
        )
        return
      }

      if (toolId !== 'select' && toolId !== 'edit' && tool?.onPointerDown) {
        const now = performance.now()
        if (now - justHandledRef.current < 50) return
        justHandledRef.current = now

        const w = worldPoint ?? approxElementPoint(el)
        const snapped = snapWorldToGrid(w, store.cameraDistance)
        tool.onPointerDown(
          {
            point: w,
            snapped,
            button: 0,
            shiftKey,
            elementId: id,
            nativeEvent: pointerEvent,
          },
          {
            toolId,
            draftVertices: store.draftVertices,
            measurePoints: store.measurePoints,
          },
        )
        return
      }

      store.selectOne(id)
    },
    [],
  )

  const renderables = useMemo(() => {
    return elements.map((el) => {
      const mod = registry.get(el.type)
      if (!mod) return null
      const Render = mod.Render
      return (
        <Render
          key={el.id}
          element={el}
          selected={selectedIds.includes(el.id)}
          onSelect={(id, point, ev) => onElementSelect(id, point, ev)}
        />
      )
    })
  }, [elements, selectedIds, onElementSelect])

  return (
    <>
      <color attach="background" args={['#ffffff']} />
      <ambientLight intensity={0.85} />
      <directionalLight position={[8, 16, 6]} intensity={0.9} />
      <hemisphereLight args={['#ffffff', '#e5e7eb', 0.4]} />

      <DotGrid />
      <LevelPlanes />
      <CameraDistanceTracker />
      <SnapTracker />
      <EditorCameraControls />
      <DraftPreview />

      <mesh
        ref={groundRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, activeY, 0]}
        onClick={onGroundClick}
      >
        <planeGeometry args={[200, 200]} />
        <meshBasicMaterial visible={false} />
      </mesh>

      <group>{renderables}</group>
    </>
  )
}

function approxElementPoint(el: {
  props: Record<string, unknown>
  type: string
}): Vec3 {
  if (el.type === 'wall') {
    const start = (el.props.start as [number, number]) ?? [0, 0]
    const end = (el.props.end as [number, number]) ?? [1, 0]
    return [(start[0] + end[0]) / 2, 0, (start[1] + end[1]) / 2]
  }
  return [0, 0, 0]
}

export function Viewport() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-white">
      <LevelsBar />
      <Canvas
        camera={{ position: [12, 14, 12], fov: 45, near: 0.1, far: 200 }}
        gl={{ antialias: true, alpha: false }}
        dpr={[1, 1.75]}
        onPointerMissed={() => {
          const tool = useEditorStore.getState().activeToolId
          if (tool === 'select' || tool === 'edit') {
            useEditorStore.getState().selectOne(null)
          }
        }}
      >
        <SceneContent />
      </Canvas>
      <ViewportHints />
    </div>
  )
}

function ViewportHints() {
  const activeToolId = useEditorStore((s) => s.activeToolId)
  const draftVertices = useEditorStore((s) => s.draftVertices)
  const measureDistance = useEditorStore((s) => s.measureDistance)
  const saveStatus = useEditorStore((s) => s.saveStatus)

  const tip = useMemo(() => {
    switch (activeToolId) {
      case 'floor.draw':
        return draftVertices.length === 0
          ? 'Clique nos pontos para desenhar o piso. Feche no primeiro ponto.'
          : `${draftVertices.length} vértices — clique no início para fechar`
      case 'wall.draw':
        return draftVertices.length === 0
          ? 'Clique no ponto inicial da parede'
          : 'Clique no ponto final da parede'
      case 'door.place':
        return 'Clique sobre uma parede para inserir a porta'
      case 'window.place':
        return 'Clique sobre uma parede para inserir a janela'
      case 'ceiling.create':
        return 'Selecione um piso e clique no viewport (ou use Criar forro)'
      case 'measure':
        return measureDistance != null
          ? `Distância: ${formatLength(measureDistance)}`
          : 'Clique em dois pontos para medir'
      case 'delete':
        return 'Clique em um elemento para apagar'
      default:
        return 'Botão direito: orbitar · Botão do meio: pan · Scroll: zoom'
    }
  }, [activeToolId, draftVertices.length, measureDistance])

  const saveLabel =
    saveStatus === 'saving'
      ? 'Salvando…'
      : saveStatus === 'saved'
        ? 'Salvo'
        : saveStatus === 'error'
          ? 'Erro ao salvar'
          : ''

  return (
    <>
      <div className="pointer-events-none absolute bottom-5 left-1/2 z-10 -translate-x-1/2 rounded-full bg-white/90 px-4 py-2 text-sm text-[var(--color-text-muted)] shadow-[var(--shadow-sm)] backdrop-blur-sm">
        {tip}
      </div>
      {saveLabel && (
        <div className="pointer-events-none absolute right-4 top-4 z-10 rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-[var(--color-text-muted)] shadow-[var(--shadow-sm)]">
          {saveLabel}
        </div>
      )}
    </>
  )
}
