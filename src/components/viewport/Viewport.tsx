import { useCallback, useMemo } from 'react'
import { Canvas, useThree, type RootState, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { registry } from '@/engine/registry'
import { snapToScene, snapWorldToGrid, getSnapStep } from '@/engine/snap'
import { getSnapCandidates, useEditorStore } from '@/store/editorStore'
import { DotGrid, CameraDistanceTracker } from '@/components/viewport/DotGrid'
import { EditorCameraControls } from '@/components/viewport/EditorCameraControls'
import { CameraRig } from '@/components/viewport/CameraRig'
import { DraftPreview } from '@/components/viewport/DraftPreview'
import { SnapTracker } from '@/components/viewport/SnapTracker'
import { LevelPlanes } from '@/components/viewport/LevelPlanes'
import { LevelsBar } from '@/components/layout/LevelsBar'
import { screenProjector } from '@/components/viewport/screen'
import { justDragged } from '@/modules/shared'
import { FOOTING_PRESETS } from '@/modules/structure/footing'
import type { ToolPointerEvent } from '@/engine/types'
import { formatLength, formatNumber } from '@/utils/format'
import type { ElementRecord, Vec2, Vec3 } from '@/types'

/** Tools whose clicks use the snapped cursor on the active level plane */
const DRAW_TOOLS = new Set([
  'floor.draw',
  'wall.draw',
  'room.draw',
  'measure',
  'footing.place',
  'pile.place',
  'column.place',
  'beam.draw',
  'slab.draw',
  'site.rect',
  'site.draw',
])
/** Tools that act on the clicked element */
const ELEMENT_TOOLS = new Set(['ceiling.create', 'door.place', 'window.place', 'delete'])

/** Ignore the duplicate event R3F can fire right after a handled click. */
let lastDispatchAt = 0
function claimDispatch(): boolean {
  const now = performance.now()
  if (now - lastDispatchAt < 50) return false
  lastDispatchAt = now
  return true
}

const clickRaycaster = new THREE.Raycaster()
const clickNdc = new THREE.Vector2()
const clickPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
const clickHit = new THREE.Vector3()

/**
 * Snap computed from the click itself (ray → active level plane → vertex/grid), the same
 * rule the cursor preview uses, so it never depends on the preview having caught up.
 */
function snapFromClick(three: RootState, nativeEvent: MouseEvent): Vec2 | null {
  const store = useEditorStore.getState()
  const rect = three.gl.domElement.getBoundingClientRect()
  clickNdc.set(
    ((nativeEvent.clientX - rect.left) / rect.width) * 2 - 1,
    -((nativeEvent.clientY - rect.top) / rect.height) * 2 + 1,
  )
  clickRaycaster.setFromCamera(clickNdc, three.camera)
  const level = store.levels.find((l) => l.id === store.activeLevelId) ?? store.levels[0]
  clickPlane.constant = -(level?.elevation ?? 0)
  if (!clickRaycaster.ray.intersectPlane(clickPlane, clickHit)) return null
  const snap = snapToScene(
    [clickHit.x, clickHit.y, clickHit.z],
    store.cameraDistance,
    getSnapCandidates(store),
    {
      cursor: [nativeEvent.clientX - rect.left, nativeEvent.clientY - rect.top],
      project: screenProjector(three.camera, rect),
    },
  )
  store.setSnapCursor(snap.point, snap.kind)
  return snap.point
}

function runTool(point: Vec3, nativeEvent: MouseEvent, three: RootState, elementId?: string) {
  const store = useEditorStore.getState()
  const tool = registry.getTool(store.activeToolId)
  if (!tool?.onPointerDown) return
  const snapped: Vec2 =
    snapFromClick(three, nativeEvent) ?? snapWorldToGrid(point, store.cameraDistance)
  const event: ToolPointerEvent = {
    point,
    snapped,
    button: 0,
    shiftKey: nativeEvent.shiftKey,
    elementId,
    nativeEvent: nativeEvent as PointerEvent,
  }
  tool.onPointerDown(event, {
    toolId: store.activeToolId,
    draftVertices: store.draftVertices,
    measurePoints: store.measurePoints,
  })
}

function elementIdOf(object: THREE.Object3D | null): string | undefined {
  for (let o = object; o; o = o.parent) {
    const id = o.userData?.elementId as string | undefined
    if (id) return id
  }
  return undefined
}

/** Same rule the renderer uses: other packages and higher levels are context only. */
function isEditable(el: ElementRecord, store: ReturnType<typeof useEditorStore.getState>): boolean {
  const activeY =
    (store.levels.find((l) => l.id === store.activeLevelId) ?? store.levels[0])?.elevation ?? 0
  const elementY = store.levels.find((l) => l.id === el.placement.levelId)?.elevation ?? 0
  if (elementY > activeY + 1e-3) return false
  const pkg = registry.get(el.type)?.package
  return store.activePackage === 'orcamento' || pkg === store.activePackage
}

/** True if the click ray also hits an editable element farther than the ground plane. */
function hasEditableHitBeyond(e: ThreeEvent<MouseEvent>): boolean {
  const store = useEditorStore.getState()
  return e.intersections.some((hit) => {
    if (hit.object === e.eventObject) return false
    const id = elementIdOf(hit.object)
    const el = id ? store.elements.find((x) => x.id === id) : undefined
    return el ? isEditable(el, store) : false
  })
}

function SceneContent() {
  const elements = useEditorStore((s) => s.elements)
  const selectedIds = useEditorStore((s) => s.selectedIds)
  const activeLevelId = useEditorStore((s) => s.activeLevelId)
  const levels = useEditorStore((s) => s.levels)
  const hiddenTypes = useEditorStore((s) => s.hiddenTypes)
  const activePackage = useEditorStore((s) => s.activePackage)
  const activeLevel = levels.find((l) => l.id === activeLevelId) ?? levels[0]
  const activeY = activeLevel?.elevation ?? 0
  const getThree = useThree((s) => s.get)

  const onGroundClick = useCallback((e: ThreeEvent<MouseEvent>) => {
    const store = useEditorStore.getState()
    // Elements below the drawing plane (sapatas, enterradas) would never get the click:
    // when selecting or deleting, let it pass through to them.
    if (
      (store.activeToolId === 'select' || store.activeToolId === 'delete') &&
      e.nativeEvent.button === 0 &&
      hasEditableHitBeyond(e)
    ) {
      return
    }
    e.stopPropagation()
    if (e.nativeEvent.button !== 0 || e.nativeEvent.shiftKey) return
    if (justDragged()) return
    if (!claimDispatch()) return
    if (store.activeToolId === 'select') {
      if (!e.nativeEvent.ctrlKey && !e.nativeEvent.metaKey) store.selectOne(null)
      return
    }
    runTool([e.point.x, e.point.y, e.point.z], e.nativeEvent, getThree())
  }, [getThree])

  const onElementSelect = useCallback((id: string, worldPoint?: Vec3, nativeEvent?: Event) => {
    const store = useEditorStore.getState()
    const toolId = store.activeToolId
    const mouse = nativeEvent as MouseEvent | undefined
    if (mouse?.shiftKey) return
    if (!claimDispatch()) return

    if ((DRAW_TOOLS.has(toolId) || ELEMENT_TOOLS.has(toolId)) && worldPoint) {
      runTool(worldPoint, mouse ?? new MouseEvent('click'), getThree(), id)
      return
    }
    if (mouse?.ctrlKey || mouse?.metaKey) store.toggleSelected(id)
    else store.selectOne(id)
  }, [getThree])

  const levelElevation = useMemo(
    () => new Map(levels.map((l) => [l.id, l.elevation])),
    [levels],
  )

  const renderables = useMemo(() => {
    return elements.map((el) => {
      if (hiddenTypes.includes(el.type)) return null
      const mod = registry.get(el.type)
      if (!mod) return null
      const Render = mod.Render
      // Context, not editable: levels above the active one and the other package's elements.
      const ghost =
        (levelElevation.get(el.placement.levelId) ?? 0) > activeY + 1e-3 ||
        (activePackage !== 'orcamento' && mod.package !== activePackage)
      return (
        <Render
          key={el.id}
          element={el}
          selected={selectedIds.includes(el.id)}
          ghost={ghost}
          onSelect={onElementSelect}
        />
      )
    })
  }, [elements, selectedIds, onElementSelect, hiddenTypes, levelElevation, activeY, activePackage])

  return (
    <>
      <color attach="background" args={['#ffffff']} />
      <ambientLight intensity={0.75} />
      <directionalLight position={[8, 16, 6]} intensity={1.0} />
      <directionalLight position={[-10, 8, -6]} intensity={0.25} />
      <hemisphereLight args={['#ffffff', '#e5e7eb', 0.4]} />

      <DotGrid />
      <LevelPlanes />
      <CameraDistanceTracker />
      <SnapTracker />
      <EditorCameraControls />
      <CameraRig />
      <DraftPreview />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, activeY, 0]} onClick={onGroundClick}>
        <planeGeometry args={[400, 400]} />
        <meshBasicMaterial visible={false} />
      </mesh>

      <group>{renderables}</group>
    </>
  )
}

export function Viewport() {
  const activeToolId = useEditorStore((s) => s.activeToolId)
  const crosshair = DRAW_TOOLS.has(activeToolId) || ELEMENT_TOOLS.has(activeToolId)

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-white"
      style={{ cursor: crosshair ? 'crosshair' : 'default' }}
    >
      <LevelsBar />
      <Canvas
        camera={{ position: [12, 14, 12], fov: 45, near: 0.1, far: 500 }}
        gl={{ antialias: true, alpha: false }}
        dpr={[1, 1.75]}
      >
        <SceneContent />
      </Canvas>
      <ViewControls />
      <ViewportHints />
    </div>
  )
}

function ViewControls() {
  const requestCamera = useEditorStore((s) => s.requestCamera)
  const hiddenTypes = useEditorStore((s) => s.hiddenTypes)
  const toggleHiddenType = useEditorStore((s) => s.toggleHiddenType)
  const ceilingsHidden = hiddenTypes.includes('ceiling')

  const btn =
    'rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-text-muted)] transition hover:bg-[var(--color-bg)] hover:text-[var(--color-text)]'

  return (
    <div className="absolute right-4 top-4 z-20 flex items-center gap-0.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white/95 p-1 shadow-[var(--shadow-md)] backdrop-blur">
      <button type="button" className={btn} onClick={() => requestCamera('iso')} title="Vista 3D">
        3D
      </button>
      <button type="button" className={btn} onClick={() => requestCamera('top')} title="Vista superior (planta)">
        Planta
      </button>
      <button type="button" className={btn} onClick={() => requestCamera('fit')} title="Enquadrar tudo (F)">
        Enquadrar
      </button>
      <div className="mx-0.5 h-4 w-px bg-[var(--color-border)]" />
      <button
        type="button"
        className={`${btn} ${ceilingsHidden ? 'text-[var(--color-accent)]' : ''}`}
        onClick={() => toggleHiddenType('ceiling')}
        title="Mostrar/ocultar forros para enxergar o interior"
      >
        {ceilingsHidden ? 'Forros ocultos' : 'Ocultar forros'}
      </button>
    </div>
  )
}

function ViewportHints() {
  const activeToolId = useEditorStore((s) => s.activeToolId)
  const draftVertices = useEditorStore((s) => s.draftVertices)
  const measureDistance = useEditorStore((s) => s.measureDistance)
  const saveStatus = useEditorStore((s) => s.saveStatus)
  const snapCursor = useEditorStore((s) => s.snapCursor)
  const snapKind = useEditorStore((s) => s.snapKind)
  const cameraDistance = useEditorStore((s) => s.cameraDistance)
  const notice = useEditorStore((s) => s.notice)
  const footingPreset = useEditorStore((s) => s.footingPreset)

  const tip = useMemo(() => {
    switch (activeToolId) {
      case 'room.draw':
        return draftVertices.length === 0
          ? 'Clique no primeiro canto do cômodo'
          : 'Clique no canto oposto — cria piso + 4 paredes · Esc cancela'
      case 'floor.draw':
        return draftVertices.length === 0
          ? 'Clique nos pontos para desenhar o piso. Feche no primeiro ponto.'
          : `${draftVertices.length} vértices — clique no início para fechar · Esc cancela`
      case 'wall.draw':
        return draftVertices.length === 0
          ? 'Clique no ponto inicial da parede'
          : 'Clique para continuar a parede · no ponto inicial fecha · Esc termina'
      case 'door.place':
        return 'Clique sobre uma parede para inserir a porta'
      case 'window.place':
        return 'Clique sobre uma parede para inserir a janela'
      case 'ceiling.create':
        return 'Clique sobre um piso para criar o forro'
      case 'footing.place': {
        const label = FOOTING_PRESETS.find((p) => p.type === footingPreset.type)?.label ?? 'Sapata'
        return `Clique para posicionar: ${label} ${footingPreset.shape} (encaixa em pilares) · troque o tipo no botão Sapata`
      }
      case 'pile.place':
        return 'Clique dentro de um bloco para colocar uma estaca (diâmetro e comprimento no painel) · Esc termina'
      case 'column.place':
        return 'Clique para posicionar o pilar (encaixa nos cantos das paredes)'
      case 'beam.draw':
        return draftVertices.length === 0
          ? 'Clique no início da viga'
          : 'Clique para continuar a viga · no ponto inicial fecha · Esc termina'
      case 'slab.draw':
        return draftVertices.length === 0
          ? 'Clique nos cantos da laje. Feche no primeiro ponto.'
          : `${draftVertices.length} vértices — clique no início para fechar · Esc cancela`
      case 'site.rect':
        return draftVertices.length === 0
          ? 'Clique no primeiro canto do terreno'
          : 'Clique no canto oposto do terreno · Esc cancela'
      case 'site.draw':
        return draftVertices.length === 0
          ? 'Clique nos cantos do terreno. Feche no primeiro ponto.'
          : `${draftVertices.length} vértices — clique no início para fechar · Esc cancela`
      case 'measure':
        return measureDistance != null
          ? `Distância: ${formatLength(measureDistance)} · clique para medir de novo`
          : 'Clique em dois pontos para medir'
      case 'delete':
        return 'Clique em um elemento para apagar'
      default:
        return 'Clique para selecionar · Ctrl+clique: vários · Botão direito: orbitar · Meio: pan · Scroll: zoom'
    }
  }, [activeToolId, draftVertices.length, measureDistance, footingPreset])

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
      <div className="pointer-events-none absolute bottom-5 left-1/2 z-10 flex max-w-[calc(100%-2rem)] -translate-x-1/2 flex-col items-center gap-2">
        {notice && (
          <div
            key={notice.id}
            className="rounded-full bg-[var(--color-text)] px-4 py-2 text-sm text-white shadow-[var(--shadow-md)]"
          >
            {notice.text}
          </div>
        )}
        <div className="rounded-full bg-white/90 px-4 py-2 text-center text-sm text-[var(--color-text-muted)] shadow-[var(--shadow-sm)] backdrop-blur-sm">
          {tip}
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-5 right-4 z-10 flex flex-col items-end gap-1 text-[11px] tabular-nums text-[var(--color-text-muted)]">
        {saveLabel && (
          <span
            className={`rounded-full bg-white/90 px-2.5 py-1 font-medium shadow-[var(--shadow-sm)] ${
              saveStatus === 'error' ? 'text-[var(--color-danger)]' : ''
            }`}
          >
            {saveLabel}
          </span>
        )}
        {snapCursor && (
          <span className="rounded-full bg-white/90 px-2.5 py-1 shadow-[var(--shadow-sm)]">
            X {formatNumber(snapCursor[0])} · Y {formatNumber(-snapCursor[1] || 0)} m ·{' '}
            {snapKind === 'vertex'
              ? 'encaixe no vértice'
              : snapKind === 'edge'
                ? 'encaixe na parede'
                : `grade ${formatNumber(getSnapStep(cameraDistance))} m`}
          </span>
        )}
      </div>
    </>
  )
}
