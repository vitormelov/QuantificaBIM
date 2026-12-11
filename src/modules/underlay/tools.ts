import { create } from 'zustand'
import type { ToolDefinition } from '@/engine/types'
import type { Vec2 } from '@/types'
import { useEditorStore } from '@/store/editorStore'

/**
 * Tools for the bases (PDF/imagens):
 *  - Calibrar escala: two clicks on a known dimension of the drawing, then type its real length.
 *  - Mover base: click a point of the drawing, then where it must go (snaps to the model).
 */

interface UnderlayToolState {
  first: Vec2 | null
  setFirst: (p: Vec2 | null) => void
}

export const useUnderlayTool = create<UnderlayToolState>((set) => ({
  first: null,
  setFirst: (first) => set({ first }),
}))

useEditorStore.subscribe((s, prev) => {
  if (s.activeToolId !== prev.activeToolId) useUnderlayTool.getState().setFirst(null)
})

function target() {
  const s = useEditorStore.getState()
  return s.underlays.find((u) => u.id === s.selectedUnderlayId) ?? null
}

function parseMeters(text: string | null): number | null {
  if (!text) return null
  const v = Number(text.replace(',', '.').replace(/[^\d.]/g, ''))
  return Number.isFinite(v) && v > 0 ? v : null
}

export function startUnderlayTool(id: 'underlay.calibrate' | 'underlay.move') {
  const s = useEditorStore.getState()
  const u = target()
  if (!u) return
  if (u.levelId !== s.activeLevelId) s.setActiveLevelId(u.levelId)
  s.setActiveTool(id)
  // Precise clicks need the plan view.
  if (s.viewMode !== 'planta') s.requestCamera('top')
  const sel = useEditorStore.getState()
  sel.selectUnderlay(u.id)
}

export const calibrateTool: ToolDefinition = {
  id: 'underlay.calibrate',
  label: 'Calibrar escala',
  icon: 'measure',
  onPointerDown: (event) => {
    const s = useEditorStore.getState()
    const u = target()
    if (!u) return s.setActiveTool('select')
    const p: Vec2 = [event.point[0], event.point[2]]
    const st = useUnderlayTool.getState()
    if (!st.first) return st.setFirst(p)
    const first = st.first
    const measured = Math.hypot(p[0] - first[0], p[1] - first[1])
    st.setFirst(null)
    if (measured < 1e-3) return
    const real = parseMeters(
      window.prompt(
        `Distância entre os dois pontos no desenho, em metros (hoje mede ${measured.toFixed(2).replace('.', ',')} m):`,
      ),
    )
    if (!real) return
    const k = real / measured
    // Scale about the first point, so it stays where it is.
    s.updateUnderlay(u.id, {
      metersPerPixel: u.metersPerPixel * k,
      position: [first[0] + (u.position[0] - first[0]) * k, first[1] + (u.position[1] - first[1]) * k],
    })
    s.setActiveTool('select')
    s.selectUnderlay(u.id)
    s.notify(`Escala calibrada: ${real.toFixed(2).replace('.', ',')} m. Agora o PDF está em tamanho real.`)
  },
}

export const moveUnderlayTool: ToolDefinition = {
  id: 'underlay.move',
  label: 'Mover base',
  icon: 'select',
  onPointerDown: (event) => {
    const s = useEditorStore.getState()
    const u = target()
    if (!u) return s.setActiveTool('select')
    const st = useUnderlayTool.getState()
    if (!st.first) return st.setFirst([event.point[0], event.point[2]])
    const to = event.snapped
    const dx = to[0] - st.first[0]
    const dz = to[1] - st.first[1]
    st.setFirst(null)
    s.updateUnderlay(u.id, { position: [u.position[0] + dx, u.position[1] + dz] })
    s.setActiveTool('select')
    s.selectUnderlay(u.id)
    s.notify('Base movida')
  },
}
