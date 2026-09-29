import { useEditorStore } from '@/store/editorStore'
import { ToolIcon } from '@/components/ui/ToolIcon'
import { tryCreateCeilingFromSelection } from '@/modules'
import { TOOLS_BY_PACKAGE } from '@/components/layout/tools'

export function Toolbar() {
  const activeToolId = useEditorStore((s) => s.activeToolId)
  const setActiveTool = useEditorStore((s) => s.setActiveTool)
  const selectedIds = useEditorStore((s) => s.selectedIds)
  const elements = useEditorStore((s) => s.elements)
  const activePackage = useEditorStore((s) => s.activePackage)
  if (activePackage === 'orcamento') return null
  const tools = TOOLS_BY_PACKAGE[activePackage]

  const selectedFloor = activePackage === 'arquitetura' && elements.find(
    (e) => selectedIds.includes(e.id) && e.type === 'floor',
  )

  return (
    <aside className="flex h-full w-[76px] shrink-0 flex-col gap-1 overflow-y-auto border-r border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 py-2">
      {tools.map((tool, i) => {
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
            className={`group relative flex flex-col items-center gap-0.5 rounded-[var(--radius-md)] px-1 py-2 transition-all duration-[var(--transition)] ${
              active
                ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent)] shadow-[var(--shadow-sm)]'
                : 'text-[var(--color-text-muted)] hover:bg-[var(--color-bg)] hover:text-[var(--color-text)]'
            }`}
            title={`${tool.label} (${i + 1})`}
          >
            <span className="absolute right-1 top-1 text-[9px] font-medium tabular-nums opacity-50">
              {i + 1}
            </span>
            <ToolIcon name={tool.icon} />
            <span className="text-[11px] font-medium tracking-tight">{tool.label}</span>
          </button>
        )
      })}

      {selectedFloor && (
        <button
          type="button"
          onClick={() => tryCreateCeilingFromSelection()}
          className="mt-auto rounded-[var(--radius-md)] bg-[var(--color-accent)] px-1 py-2.5 text-[11px] font-semibold text-white transition-opacity hover:opacity-90"
        >
          Criar forro
        </button>
      )}
    </aside>
  )
}
