import { create } from 'zustand'
import { registry } from '@/engine/registry'
import type { ToolDefinition } from '@/engine/types'
import type { ElementRecord, Vec2 } from '@/types'
import { useEditorStore, type NewElement } from '@/store/editorStore'
import { createId } from '@/utils/id'
import { acceptDrawClick } from '@/utils/drawGuard'
import { anchorOf, isMovable, planMove, translateProps } from '@/modules/structure/connections'

/**
 * Copies of elements, with what is attached to them: a column brings its footing and
 * piles, a wall its doors and windows, a floor its ceiling. Connections are re-pointed
 * to the new pieces.
 */

/** "Clipboard": what Ctrl+V / the copy tool places */
let clipboard: { ids: string[]; anchor: Vec2 } | null = null

/** The full set copied for the given elements (themselves + attached pieces). */
export function copySet(ids: string[], elements: ElementRecord[]): ElementRecord[] {
  const movable = ids.filter((id) => {
    const el = elements.find((e) => e.id === id)
    return el ? isMovable(el) : false
  })
  const set = new Set(planMove(movable, elements).whole)
  // Openings live on their wall: copy them with it.
  for (const e of elements) if (e.relations.hostId && set.has(e.relations.hostId) && e.type !== 'pile') set.add(e.id)
  return elements.filter((e) => set.has(e.id))
}

/** NewElements for copies of `source` shifted by each offset (ids remapped per copy). */
function buildCopies(source: ElementRecord[], offsets: Vec2[], all: ElementRecord[]): NewElement[] {
  const counters = new Map<string, number>()
  const nextName = (el: ElementRecord) => {
    const mod = registry.get(el.type)
    const n = (counters.get(el.type) ?? all.filter((e) => e.type === el.type).length) + 1
    counters.set(el.type, n)
    return mod?.defaultName ? mod.defaultName(n) : `${el.name} (cópia)`
  }
  const out: NewElement[] = []
  for (const [dx, dz] of offsets) {
    const ids = new Map(source.map((e) => [e.id, createId()]))
    const remap = (id: unknown) => (typeof id === 'string' && ids.has(id) ? ids.get(id)! : undefined)
    for (const el of source) {
      // Openings keep their offset along the (copied) wall.
      const hostedOpening = el.relations.hostId && el.type !== 'pile' && ids.has(el.relations.hostId)
      const props: Record<string, unknown> = {
        ...structuredClone(el.props),
        ...(hostedOpening ? {} : translateProps(el, dx, dz)),
      }
      // A footing copied without its column would claim the original column: drop the link.
      if (typeof props.columnId === 'string' && props.columnId) props.columnId = remap(props.columnId) ?? ''
      const relations = { ...el.relations }
      for (const key of ['hostId', 'roomId', 'parentId'] as const) {
        const r = remap(relations[key])
        if (r) relations[key] = r
      }
      out.push({
        id: ids.get(el.id),
        type: el.type,
        name: nextName(el),
        transform: structuredClone(el.transform),
        props,
        relations,
        placement: { ...el.placement },
      })
    }
  }
  return out
}

/** Adds copies of the given elements at the offsets; selects the copies of the originals. */
export function placeCopies(ids: string[], offsets: Vec2[]) {
  const store = useEditorStore.getState()
  const source = copySet(ids, store.elements)
  if (!source.length || !offsets.length) return
  const created = buildCopies(source, offsets, store.elements)
  store.addElements(created)
  // Select the copies of what was picked (not the footing / openings that came along).
  const perCopy = source.length
  const picked = new Set(ids)
  const last = created.slice(-perCopy)
  const sel = last.filter((_, i) => picked.has(source[i].id)).map((e) => e.id!)
  store.setSelectedIds(sel)
  const extra = source.length - ids.length
  store.notify(
    `${offsets.length} cópia${offsets.length > 1 ? 's' : ''} criada${offsets.length > 1 ? 's' : ''}` +
      (extra > 0 ? ` (com ${extra} peça(s) conectada(s) em cada)` : ''),
  )
}

/** Repeats the selection N times, each one shifted by `step` from the previous. */
export function repeatCopies(ids: string[], count: number, step: Vec2) {
  const offsets: Vec2[] = Array.from({ length: Math.max(1, Math.round(count)) }, (_, i) => [step[0] * (i + 1), step[1] * (i + 1)])
  placeCopies(ids, offsets)
}

/** Remembers the selection for pasting; returns false if nothing can be copied. */
export function copyToClipboard(ids: string[]): boolean {
  const store = useEditorStore.getState()
  const els = ids.map((id) => store.elements.find((e) => e.id === id)).filter((e): e is ElementRecord => !!e && isMovable(e))
  const anchor = els.length ? anchorOf(els[0]) : null
  if (!anchor) return false
  clipboard = { ids: els.map((e) => e.id), anchor: [...anchor] as Vec2 }
  return true
}

export function getClipboard() {
  const store = useEditorStore.getState()
  if (!clipboard) return null
  const ids = clipboard.ids.filter((id) => store.elements.some((e) => e.id === id))
  return ids.length ? { ...clipboard, ids } : null
}

/** Copy the selection and start placing copies by clicking. */
export function startCopyPlacement(ids: string[]) {
  const store = useEditorStore.getState()
  if (!copyToClipboard(ids)) {
    store.notify('Esse elemento não pode ser copiado assim (portas e janelas vão junto com a parede)')
    return
  }
  const selected = store.selectedIds
  store.setActiveTool('copy.place')
  store.setSelectedIds(selected)
  store.notify('Clique onde quer cada cópia · Esc termina')
}

export const copyTool: ToolDefinition = {
  id: 'copy.place',
  label: 'Copiar',
  icon: 'select',
  onPointerDown: (event) => {
    if (!acceptDrawClick(event.snapped, 150)) return
    const clip = getClipboard()
    if (!clip) return
    placeCopies(clip.ids, [[event.snapped[0] - clip.anchor[0], event.snapped[1] - clip.anchor[1]]])
  },
}

/*
 * Ferramenta Copiar (like Revit's CO): pick what to copy (click / window selection, or what
 * is already selected) → confirm → click a base point → each click places a copy at that
 * offset, showing the distance to the original. Esc ends.
 */
type CopyPhase = 'pick' | 'base' | 'place' | null

interface CopyState {
  phase: CopyPhase
  ids: string[]
  base: Vec2 | null
}

export const useCopyTool = create<CopyState>(() => ({ phase: null, ids: [], base: null }))

const resetCopy = () => useCopyTool.setState({ phase: null, ids: [], base: null })

/** Starts Copiar: with a selection it goes straight to the base point, else asks to pick. */
export function startCopy() {
  const store = useEditorStore.getState()
  const ids = store.selectedIds.filter((id) => {
    const el = store.elements.find((e) => e.id === id)
    return el ? isMovable(el) : false
  })
  if (ids.length) {
    useCopyTool.setState({ phase: 'base', ids, base: null })
    if (store.activeToolId !== 'copy') store.setActiveTool('copy')
    store.setSelectedIds(ids)
    store.notify('Copiar: clique no ponto de partida (ex.: o centro ou um canto do pilar)')
  } else {
    useCopyTool.setState({ phase: 'pick', ids: [], base: null })
    if (store.activeToolId !== 'select') store.setActiveTool('select')
  }
}

/** "Confirmar": what is selected now is what will be copied. */
export function confirmCopyPick() {
  const store = useEditorStore.getState()
  if (!store.selectedIds.length) {
    store.notify('Selecione pelo menos um elemento para copiar')
    return
  }
  startCopy()
}

export function cancelCopy() {
  resetCopy()
  const store = useEditorStore.getState()
  if (store.activeToolId === 'copy') store.setActiveTool('select')
}

// The toolbar (or a number key) only switches the tool: start the flow from there; leaving
// the tool (Esc, another tool) ends it.
useEditorStore.subscribe((s, prev) => {
  if (s.activeToolId === prev.activeToolId) return
  const phase = useCopyTool.getState().phase
  if (s.activeToolId === 'copy' && (phase === null || phase === 'pick')) queueMicrotask(startCopy)
  else if (phase === 'pick') {
    // Picking happens with the select tool; any other tool abandons the copy.
    if (s.activeToolId !== 'select') resetCopy()
  } else if (prev.activeToolId === 'copy') resetCopy()
})

export const copyRevitTool: ToolDefinition = {
  id: 'copy',
  label: 'Copiar',
  icon: 'copy',
  onPointerDown: (event) => {
    const st = useCopyTool.getState()
    if (st.phase === 'base') {
      useCopyTool.setState({ phase: 'place', base: [...event.snapped] as Vec2 })
      return
    }
    if (st.phase !== 'place' || !st.base) return
    if (!acceptDrawClick(event.snapped, 150)) return
    const d: Vec2 = [event.snapped[0] - st.base[0], event.snapped[1] - st.base[1]]
    if (Math.hypot(d[0], d[1]) < 1e-4) return
    placeCopies(st.ids, [d])
    const store = useEditorStore.getState()
    const dist = Math.hypot(d[0], d[1]).toFixed(2).replace('.', ',')
    store.notify(`Cópia a ${dist} m do original · clique de novo para mais uma · Esc termina`)
    // Keep the originals as the source of the next copy.
    store.setSelectedIds(st.ids)
  },
}
