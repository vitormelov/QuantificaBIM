import { useEditorStore } from '@/store/editorStore'
import { ToolIcon } from '@/components/ui/ToolIcon'
import { tryCreateCeilingFromSelection } from '@/modules'

const TOOLS = [
  { id: 'floor.draw', label: 'Piso', icon: 'floor' },
  { id: 'wall.draw', label: 'Parede', icon: 'wall' },
  { id: 'ceiling.create', label: 'Forro', icon: 'ceiling' },
  { id: 'door.place', label: 'Porta', icon: 'door' },
  { id: 'window.place', label: 'Janela', icon: 'window' },
  { id: 'measure', label: 'Medir', icon: 'measure' },
  { id: 'edit', label: 'Editar', icon: 'edit' },
  { id: 'delete', label: 'Apagar', icon: 'delete' },
] as const

export function Toolbar() {
  const activeToolId = useEditorStore((s) => s.activeToolId)
  const setActiveTool = useEditorStore((s) => s.setActiveTool)
  const selectedIds = useEditorStore((s) => s.selectedIds)
  const elements = useEditorStore((s) => s.elements)

  const selectedFloor = elements.find(
    (e) => selectedIds.includes(e.id) && e.type === 'floor',
  )

  return (
    <aside className="flex h-full w-[88px] shrink-0 flex-col gap-1.5 border-r border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-3">
      {TOOLS.map((tool) => {
        const active = activeToolId === tool.id
        return (
          <button
            key={tool.id}
            type="button"
            onClick={() => {
              if (tool.id === 'ceiling.create' && selectedFloor) {
                tryCreateCeilingFromSelection()
                return
              }
              setActiveTool(tool.id)
            }}
            className={`group flex flex-col items-center gap-1 rounded-[var(--radius-md)] px-1.5 py-2.5 transition-all duration-[var(--transition)] ${
              active
                ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent)] shadow-[var(--shadow-sm)]'
                : 'text-[var(--color-text-muted)] hover:bg-[var(--color-bg)] hover:text-[var(--color-text)]'
            }`}
            title={tool.label}
          >
            <ToolIcon name={tool.icon} />
            <span className="text-[11px] font-medium tracking-tight">{tool.label}</span>
          </button>
        )
      })}

      {selectedFloor && (
        <button
          type="button"
          onClick={() => tryCreateCeilingFromSelection()}
          className="mt-auto rounded-[var(--radius-md)] bg-[var(--color-accent)] px-2 py-2.5 text-[11px] font-semibold text-white transition-opacity hover:opacity-90"
        >
          Criar forro
        </button>
      )}
    </aside>
  )
}
