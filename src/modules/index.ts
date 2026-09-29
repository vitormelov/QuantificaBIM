import { registry } from '@/engine/registry'
import { floorModule } from '@/modules/floor'
import { wallModule } from '@/modules/wall'
import { ceilingModule, createCeilingFromFloor } from '@/modules/ceiling'
import { doorModule, windowModule } from '@/modules/door'
import type { ToolDefinition } from '@/engine/types'
import { distance2 } from '@/geometry/polygon'
import { useEditorStore } from '@/store/editorStore'
import { acceptDrawClick } from '@/utils/drawGuard'

const builtinTools: ToolDefinition[] = [
  {
    id: 'select',
    label: 'Selecionar',
    icon: 'select',
    onPointerDown: (event) => {
      const store = useEditorStore.getState()
      if (event.elementId) store.selectOne(event.elementId)
      else store.selectOne(null)
    },
  },
  {
    id: 'measure',
    label: 'Medir',
    icon: 'measure',
    onPointerDown: (event) => {
      if (!acceptDrawClick(event.snapped, 200)) return
      const store = useEditorStore.getState()
      const pts = [...store.measurePoints, event.snapped]
      if (pts.length >= 2) {
        const d = distance2(pts[0], pts[1])
        store.setMeasurePoints([pts[0], pts[1]])
        store.setMeasureDistance(d)
      } else {
        store.setMeasurePoints(pts)
        store.setMeasureDistance(null)
      }
    },
  },
  {
    id: 'edit',
    label: 'Editar',
    icon: 'edit',
    onPointerDown: (event) => {
      const store = useEditorStore.getState()
      if (event.elementId) store.selectOne(event.elementId)
    },
  },
  {
    id: 'delete',
    label: 'Apagar',
    icon: 'delete',
    onPointerDown: (event) => {
      const store = useEditorStore.getState()
      if (event.elementId) {
        store.deleteElements([event.elementId])
        return
      }
      store.deleteSelected()
    },
  },
]

let registered = false

export function registerAllModules() {
  if (registered) return
  registry.clear()
  registry.register(floorModule)
  registry.register(wallModule)
  registry.register(ceilingModule)
  registry.register(doorModule)
  registry.register(windowModule)
  for (const tool of builtinTools) {
    registry.registerTool(tool)
  }
  registered = true
}

export function tryCreateCeilingFromSelection() {
  const store = useEditorStore.getState()
  const floor = store.elements.find(
    (e) => store.selectedIds.includes(e.id) && e.type === 'floor',
  )
  if (floor) createCeilingFromFloor(floor)
}

export { builtinTools }
