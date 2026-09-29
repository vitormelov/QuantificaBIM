import { Link } from 'react-router-dom'
import { Toolbar } from '@/components/layout/Toolbar'
import { SidePanel } from '@/components/layout/SidePanel'
import { Viewport } from '@/components/viewport/Viewport'
import { useEditorStore } from '@/store/editorStore'
import { useEditorShortcuts } from '@/hooks/useEditorShortcuts'

export function AppShell() {
  useEditorShortcuts()
  const project = useEditorStore((s) => s.project)

  return (
    <div className="flex h-full flex-col bg-[var(--color-bg)]">
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4">
        <div className="flex items-center gap-3">
          <Link
            to="/projetos"
            className="text-sm text-[var(--color-text-muted)] transition hover:text-[var(--color-text)]"
          >
            ← Projetos
          </Link>
          <div className="h-4 w-px bg-[var(--color-border)]" />
          <h1 className="text-sm font-semibold tracking-tight">
            {project?.meta.name ?? 'Projeto'}
          </h1>
        </div>
        <p className="font-[family-name:var(--font-display)] text-sm font-semibold tracking-tight text-[var(--color-text)]">
          QuantificaBIM
        </p>
      </header>
      <div className="flex min-h-0 flex-1">
        <Toolbar />
        <main className="min-w-0 flex-1">
          <Viewport />
        </main>
        <SidePanel />
      </div>
    </div>
  )
}
