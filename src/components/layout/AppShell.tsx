import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Toolbar } from '@/components/layout/Toolbar'
import { SidePanel } from '@/components/layout/SidePanel'
import { Viewport } from '@/components/viewport/Viewport'
import { useEditorStore } from '@/store/editorStore'
import { useEditorShortcuts } from '@/hooks/useEditorShortcuts'
import { TextField } from '@/components/ui/fields'
import { formatCurrency } from '@/utils/format'

export function AppShell() {
  useEditorShortcuts()
  const project = useEditorStore((s) => s.project)
  const updateMeta = useEditorStore((s) => s.updateMeta)
  const undo = useEditorStore((s) => s.undo)
  const redo = useEditorStore((s) => s.redo)
  const total = useEditorStore((s) => s.summary.estimatedTotal)
  // On narrow screens start with the panel closed so the 3D view keeps its space.
  const [panelOpen, setPanelOpen] = useState(() => window.innerWidth >= 1000)

  return (
    <div className="flex h-full flex-col bg-[var(--color-bg)]">
      <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/projetos"
            className="text-sm text-[var(--color-text-muted)] transition hover:text-[var(--color-text)]"
          >
            ← Projetos
          </Link>
          <div className="h-4 w-px bg-[var(--color-border)]" />
          <TextField
            value={project?.meta.name ?? 'Projeto'}
            onCommit={(name) => updateMeta({ name })}
            className="w-56 min-w-0 rounded-[var(--radius-sm)] border border-transparent bg-transparent px-2 py-1 text-sm font-semibold tracking-tight outline-none transition hover:border-[var(--color-border)] focus:border-[var(--color-accent)] focus:bg-white"
          />
          <div className="h-4 w-px bg-[var(--color-border)]" />
          <button
            type="button"
            onClick={undo}
            title="Desfazer (Ctrl+Z)"
            className="rounded-[var(--radius-sm)] px-2 py-1 text-sm text-[var(--color-text-muted)] transition hover:bg-[var(--color-bg)] hover:text-[var(--color-text)]"
          >
            ↶
          </button>
          <button
            type="button"
            onClick={redo}
            title="Refazer (Ctrl+Y)"
            className="rounded-[var(--radius-sm)] px-2 py-1 text-sm text-[var(--color-text-muted)] transition hover:bg-[var(--color-bg)] hover:text-[var(--color-text)]"
          >
            ↷
          </button>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="hidden font-[family-name:var(--font-display)] text-sm font-semibold tracking-tight md:inline">
            QuantificaBIM
          </span>
          <button
            type="button"
            onClick={() => setPanelOpen((o) => !o)}
            title={panelOpen ? 'Recolher painel' : 'Mostrar propriedades e orçamento'}
            className={`rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-medium tabular-nums transition ${
              panelOpen
                ? 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                : 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
            }`}
          >
            {panelOpen ? 'Recolher painel ›' : `‹ ${formatCurrency(total)}`}
          </button>
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <Toolbar />
        <main className="min-w-0 flex-1">
          <Viewport />
        </main>
        {panelOpen && <SidePanel />}
      </div>
    </div>
  )
}
