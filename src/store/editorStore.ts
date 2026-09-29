import { create } from 'zustand'
import { historyManager } from '@/engine/history'
import { persistenceBridge } from '@/engine/persistence'
import { quantifyAll } from '@/engine/quantify'
import { getByHost } from '@/engine/quantify'
import type { AuthUser } from '@/services/auth'
import { costCatalogService } from '@/services/costCatalog'
import { projectService } from '@/services/projects'
import type {
  ElementPlacement,
  ElementRecord,
  Level,
  Project,
  ProjectMeta,
  QuantitySummary,
  Vec2,
} from '@/types'
import { createId, stampMeta, touchMeta } from '@/utils/id'
import {
  addLevelAbove,
  createDefaultLevels,
  MAX_LEVELS,
  recomputeElevations,
  removeTopLevel,
} from '@/utils/levels'

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

interface EditorState {
  user: AuthUser | null
  project: Project | null
  elements: ElementRecord[]
  levels: Level[]
  activeLevelId: string | null
  selectedIds: string[]
  activeToolId: string
  draftVertices: Vec2[]
  measurePoints: Vec2[]
  measureDistance: number | null
  snapCursor: Vec2 | null
  saveStatus: SaveStatus
  summary: QuantitySummary
  cameraDistance: number

  setUser: (user: AuthUser | null) => void
  loadProject: (project: Project) => void
  clearProject: () => void
  setActiveTool: (toolId: string) => void
  setActiveLevelId: (id: string) => void
  setLevels: (levels: Level[]) => void
  addPavement: () => boolean
  removeTopPavement: () => boolean
  updateLevel: (id: string, patch: Partial<Level>) => void
  setSelectedIds: (ids: string[]) => void
  selectOne: (id: string | null) => void
  setDraftVertices: (vertices: Vec2[]) => void
  setMeasurePoints: (points: Vec2[]) => void
  setMeasureDistance: (d: number | null) => void
  setSnapCursor: (point: Vec2 | null) => void
  setCameraDistance: (d: number) => void
  setElements: (elements: ElementRecord[], pushHistory?: boolean) => void
  addElement: (element: Omit<ElementRecord, 'id' | 'meta'> & { id?: string }) => string
  updateElement: (id: string, patch: Partial<ElementRecord>) => void
  updateElementProps: (id: string, props: Record<string, unknown>) => void
  updateElementPlacement: (id: string, placement: Partial<ElementPlacement>) => void
  deleteSelected: () => void
  deleteElements: (ids: string[]) => void
  undo: () => void
  redo: () => void
  recomputeSummary: () => void
  configureAutosave: () => void
  touchAutosave: () => void
  updateMeta: (patch: Partial<ProjectMeta>) => void
}

const emptySummary: QuantitySummary = {
  floorsArea: 0,
  wallsArea: 0,
  ceilingsArea: 0,
  skirtingLength: 0,
  estimatedTotal: 0,
  lineItems: [],
}

function recompute(elements: ElementRecord[]): QuantitySummary {
  return quantifyAll(elements, costCatalogService.getSync())
}

export const useEditorStore = create<EditorState>((set, get) => ({
  user: null,
  project: null,
  elements: [],
  levels: [],
  activeLevelId: null,
  selectedIds: [],
  activeToolId: 'select',
  draftVertices: [],
  measurePoints: [],
  measureDistance: null,
  snapCursor: null,
  saveStatus: 'idle',
  summary: emptySummary,
  cameraDistance: 30,

  setUser: (user) => set({ user }),

  loadProject: (project) => {
    historyManager.clear()
    const levels =
      project.document.levels?.length > 0
        ? project.document.levels
        : createDefaultLevels()
    set({
      project,
      elements: structuredClone(project.document.elements),
      levels: structuredClone(levels),
      activeLevelId: levels[0]?.id ?? null,
      selectedIds: [],
      draftVertices: [],
      measurePoints: [],
      measureDistance: null,
      snapCursor: null,
      activeToolId: 'select',
      summary: recompute(project.document.elements),
      saveStatus: 'idle',
    })
    get().configureAutosave()
  },

  clearProject: () => {
    persistenceBridge.dispose()
    historyManager.clear()
    set({
      project: null,
      elements: [],
      levels: [],
      activeLevelId: null,
      selectedIds: [],
      summary: emptySummary,
      draftVertices: [],
      measurePoints: [],
      measureDistance: null,
      snapCursor: null,
      activeToolId: 'select',
      saveStatus: 'idle',
    })
  },

  setActiveTool: (toolId) =>
    set({
      activeToolId: toolId,
      draftVertices: [],
      measurePoints: [],
      measureDistance: null,
      snapCursor: null,
    }),

  setActiveLevelId: (id) =>
    set({
      activeLevelId: id,
      draftVertices: [],
      measurePoints: [],
      measureDistance: null,
      snapCursor: null,
    }),

  setLevels: (levels) => {
    set({ levels })
    get().touchAutosave()
  },

  addPavement: () => {
    const next = addLevelAbove(get().levels)
    if (!next) return false
    set({ levels: next, activeLevelId: next[next.length - 1].id })
    get().touchAutosave()
    return true
  },

  removeTopPavement: () => {
    const { levels, activeLevelId, elements } = get()
    const sorted = [...levels].sort((a, b) => a.index - b.index)
    const top = sorted[sorted.length - 1]
    if (!top || levels.length <= 1) return false

    const onTop = elements.filter((e) => e.placement.levelId === top.id)
    if (onTop.length > 0) {
      const ok = confirm(
        `O pavimento "${top.name}" possui ${onTop.length} elemento(s). Remover mesmo assim?`,
      )
      if (!ok) return false
    }

    const nextLevels = removeTopLevel(levels)
    if (!nextLevels) return false
    const fallbackId = nextLevels[nextLevels.length - 1]?.id ?? null
    const nextElements = elements.filter((e) => e.placement.levelId !== top.id)
    set({
      levels: nextLevels,
      elements: nextElements,
      summary: recompute(nextElements),
      activeLevelId:
        activeLevelId === top.id ? fallbackId : activeLevelId,
      selectedIds: [],
    })
    get().touchAutosave()
    return true
  },

  updateLevel: (id, patch) => {
    let levels = get().levels.map((l) => (l.id === id ? { ...l, ...patch } : l))
    if (patch.height != null || patch.elevation != null) {
      levels = recomputeElevations(levels)
      // Preserve ground elevation if user edited it on index 0
      if (patch.elevation != null) {
        const ground = levels.find((l) => l.index === 0)
        if (ground && ground.id === id) {
          levels = recomputeElevations(
            levels.map((l) =>
              l.id === id ? { ...l, elevation: patch.elevation! } : l,
            ),
          )
        }
      }
    }
    set({ levels })
    get().touchAutosave()
  },

  setSelectedIds: (ids) => set({ selectedIds: ids }),

  selectOne: (id) => set({ selectedIds: id ? [id] : [] }),

  setDraftVertices: (vertices) => set({ draftVertices: vertices }),

  setMeasurePoints: (points) => set({ measurePoints: points }),

  setMeasureDistance: (d) => set({ measureDistance: d }),

  setSnapCursor: (point) => {
    const prev = get().snapCursor
    if (point === null) {
      if (prev !== null) set({ snapCursor: null })
      return
    }
    if (prev && prev[0] === point[0] && prev[1] === point[1]) return
    set({ snapCursor: point })
  },

  setCameraDistance: (d) => set({ cameraDistance: d }),

  setElements: (elements, pushHistory = true) => {
    const prev = get().elements
    if (pushHistory) {
      historyManager.push({
        type: 'setElements',
        before: structuredClone(prev),
        after: structuredClone(elements),
      })
    }
    set({ elements, summary: recompute(elements) })
    get().touchAutosave()
  },

  addElement: (partial) => {
    const id = partial.id ?? createId()
    const { activeLevelId, levels } = get()
    const levelId =
      (partial.placement?.levelId && partial.placement.levelId !== ''
        ? partial.placement.levelId
        : null) ??
      activeLevelId ??
      levels[0]?.id ??
      ''
    const element: ElementRecord = {
      id,
      type: partial.type,
      name: partial.name,
      transform: partial.transform,
      props: partial.props,
      relations: partial.relations,
      placement: {
        levelId,
        offset: partial.placement?.offset ?? 0,
      },
      meta: stampMeta(),
    }
    const next = [...get().elements, element]
    get().setElements(next)
    set({ selectedIds: [id] })
    return id
  },

  updateElement: (id, patch) => {
    const next = get().elements.map((el) =>
      el.id === id
        ? {
            ...el,
            ...patch,
            props: patch.props ? { ...el.props, ...patch.props } : el.props,
            relations: patch.relations
              ? { ...el.relations, ...patch.relations }
              : el.relations,
            transform: patch.transform
              ? { ...el.transform, ...patch.transform }
              : el.transform,
            placement: patch.placement
              ? { ...el.placement, ...patch.placement }
              : el.placement,
            meta: touchMeta(el.meta),
          }
        : el,
    )
    get().setElements(next)
  },

  updateElementProps: (id, props) => {
    get().updateElement(id, { props })
  },

  updateElementPlacement: (id, placement) => {
    const el = get().elements.find((e) => e.id === id)
    if (!el) return
    get().updateElement(id, {
      placement: { ...el.placement, ...placement },
    })
  },

  deleteSelected: () => {
    const { selectedIds } = get()
    if (selectedIds.length === 0) return
    get().deleteElements(selectedIds)
  },

  deleteElements: (ids) => {
    const idSet = new Set(ids)
    for (const el of get().elements) {
      if (el.relations.hostId && idSet.has(el.relations.hostId)) {
        idSet.add(el.id)
      }
      if (el.relations.roomId && idSet.has(el.relations.roomId)) {
        idSet.add(el.id)
      }
      if (el.relations.parentId && idSet.has(el.relations.parentId)) {
        idSet.add(el.id)
      }
    }
    const next = get().elements.filter((el) => !idSet.has(el.id))
    get().setElements(next)
    set({ selectedIds: [] })
  },

  undo: () => {
    const result = historyManager.undo()
    if (!result) return
    set({ elements: result, summary: recompute(result), selectedIds: [] })
    get().touchAutosave()
  },

  redo: () => {
    const result = historyManager.redo()
    if (!result) return
    set({ elements: result, summary: recompute(result), selectedIds: [] })
    get().touchAutosave()
  },

  recomputeSummary: () => set({ summary: recompute(get().elements) }),

  configureAutosave: () => {
    persistenceBridge.configure(
      async () => {
        const { project, elements, levels } = get()
        if (!project) return
        const next: Project = {
          meta: { ...project.meta, updatedAt: Date.now() },
          document: {
            version: project.document.version,
            elements: structuredClone(elements),
            levels: structuredClone(levels),
          },
        }
        await projectService.save(next)
        set({ project: next })
      },
      (status) => set({ saveStatus: status }),
    )
  },

  touchAutosave: () => {
    if (!get().project) return
    persistenceBridge.schedule()
  },

  updateMeta: (patch) => {
    const { project } = get()
    if (!project) return
    const next = {
      ...project,
      meta: { ...project.meta, ...patch, updatedAt: Date.now() },
    }
    set({ project: next })
    get().touchAutosave()
  },
}))

export function getHostOpenings(hostId: string): ElementRecord[] {
  return getByHost(useEditorStore.getState().elements, hostId)
}

export { MAX_LEVELS }
