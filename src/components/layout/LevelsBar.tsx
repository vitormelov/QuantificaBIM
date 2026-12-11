import { useState, type ReactNode } from 'react'
import { useEditorStore } from '@/store/editorStore'
import { MAX_LEVELS } from '@/utils/levels'
import { formatNumber } from '@/utils/format'
import { NumberField } from '@/components/ui/fields'

const smallInput =
  'mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] px-2 py-1 text-xs outline-none focus:border-[var(--color-accent)]'

/** Collapsible branch of the browser tree. */
function Branch({ title, children, defaultOpen = true }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-1 px-2 py-1 text-left text-[11px] font-semibold text-[var(--color-text)] hover:bg-[var(--color-bg)]"
      >
        <span className={`inline-block w-3 text-[9px] text-[var(--color-text-muted)] transition ${open ? 'rotate-90' : ''}`}>▶</span>
        {title}
      </button>
      {open && <ul className="pb-1">{children}</ul>}
    </li>
  )
}

function Leaf({
  label,
  sub,
  active,
  icon,
  onClick,
  onDoubleClick,
  title,
}: {
  label: ReactNode
  sub?: string
  active: boolean
  icon: string
  onClick: () => void
  onDoubleClick?: () => void
  title?: string
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        onDoubleClick={onDoubleClick}
        title={title}
        className={`flex w-full items-center gap-1.5 py-1 pl-7 pr-2 text-left transition ${
          active ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent)]' : 'text-[var(--color-text)] hover:bg-[var(--color-bg)]'
        }`}
      >
        <span className="w-3 text-center text-[10px] opacity-70">{icon}</span>
        <span className="min-w-0 flex-1 truncate text-xs font-medium">{label}</span>
        {sub && <span className="text-[10px] tabular-nums text-[var(--color-text-muted)]">{sub}</span>}
      </button>
    </li>
  )
}

/**
 * Navegador de projeto (like Revit's Project Browser): floor plans per level, the 3D view
 * and the levels themselves. A floor plan opens that level seen straight from above.
 */
export function LevelsBar() {
  const levels = useEditorStore((s) => s.levels)
  const activeLevelId = useEditorStore((s) => s.activeLevelId)
  const viewMode = useEditorStore((s) => s.viewMode)
  const setActiveLevelId = useEditorStore((s) => s.setActiveLevelId)
  const requestCamera = useEditorStore((s) => s.requestCamera)
  const addPavement = useEditorStore((s) => s.addPavement)
  const removeTopPavement = useEditorStore((s) => s.removeTopPavement)
  const updateLevel = useEditorStore((s) => s.updateLevel)
  const [collapsed, setCollapsed] = useState(false)
  const [renaming, setRenaming] = useState<string | null>(null)

  const sorted = [...levels].sort((a, b) => b.index - a.index)
  const active = levels.find((l) => l.id === activeLevelId)

  const openPlan = (id: string) => {
    setActiveLevelId(id)
    requestCamera('top')
  }

  const nameOf = (id: string, name: string) =>
    renaming === id ? (
      <input
        autoFocus
        defaultValue={name}
        onClick={(e) => e.stopPropagation()}
        onBlur={(e) => {
          const v = e.currentTarget.value.trim()
          if (v) updateLevel(id, { name: v })
          setRenaming(null)
        }}
        onKeyDown={(e) => {
          e.stopPropagation()
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') setRenaming(null)
        }}
        className="w-full rounded border border-[var(--color-accent)] px-1 text-xs text-[var(--color-text)] outline-none"
      />
    ) : (
      name
    )

  return (
    <div className="pointer-events-auto absolute left-4 top-4 z-20 flex max-h-[min(75vh,520px)] w-[220px] flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-white/95 shadow-[var(--shadow-md)] backdrop-blur">
      <button
        type="button"
        onClick={() => setCollapsed(!collapsed)}
        className="flex items-center justify-between border-b border-[var(--color-border)] px-3 py-2 text-left"
        title={collapsed ? 'Abrir o navegador de projeto' : 'Recolher'}
      >
        <span>
          <span className="block text-xs font-semibold tracking-tight">Navegador de projeto</span>
          <span className="block text-[10px] text-[var(--color-text-muted)]">
            {viewMode === 'planta' ? `Planta: ${active?.name ?? '—'}` : 'Vista 3D'} · ativo: {active?.name ?? '—'}
          </span>
        </span>
        <span className="text-[10px] text-[var(--color-text-muted)]">{collapsed ? '▼' : '▲'}</span>
      </button>

      {!collapsed && (
        <>
          <ul className="min-h-0 flex-1 overflow-y-auto py-1">
            <Branch title="Plantas de piso">
              {sorted.map((level) => (
                <Leaf
                  key={level.id}
                  icon="▦"
                  label={level.name}
                  active={viewMode === 'planta' && level.id === activeLevelId}
                  onClick={() => openPlan(level.id)}
                  title="Abrir a planta baixa deste pavimento"
                />
              ))}
            </Branch>
            <Branch title="Vistas 3D">
              <Leaf icon="◈" label="3D" active={viewMode === '3d'} onClick={() => requestCamera('iso')} title="Vista 3D de todo o projeto" />
            </Branch>
            <Branch title="Pavimentos (níveis)">
              {sorted.map((level) => (
                <Leaf
                  key={level.id}
                  icon="⊼"
                  label={nameOf(level.id, level.name)}
                  sub={`${level.elevation >= 0 ? '+' : ''}${formatNumber(level.elevation)}`}
                  active={level.id === activeLevelId}
                  onClick={() => setActiveLevelId(level.id)}
                  onDoubleClick={() => setRenaming(level.id)}
                  title="Clique: trabalhar neste pavimento · Duplo clique: renomear"
                />
              ))}
            </Branch>
          </ul>

          {active && (
            <div className="space-y-2 border-t border-[var(--color-border)] px-3 py-2">
              <p className="text-[10px] text-[var(--color-text-muted)]">
                <span className="font-semibold text-[var(--color-text)]">{active.name}</span> · elev. {formatNumber(active.elevation)} m
              </p>
              <label className="block text-[10px] font-medium text-[var(--color-text-muted)]">
                Altura do pavimento (m)
                <NumberField
                  min={2.4}
                  max={6}
                  step={0.05}
                  value={active.height}
                  onCommit={(height) => updateLevel(active.id, { height })}
                  className={smallInput}
                />
              </label>
              {active.index === 0 && (
                <label className="block text-[10px] font-medium text-[var(--color-text-muted)]">
                  Elevação do térreo (m)
                  <NumberField
                    min={-10}
                    max={10}
                    step={0.05}
                    value={active.elevation}
                    onCommit={(elevation) => updateLevel(active.id, { elevation })}
                    className={smallInput}
                  />
                </label>
              )}
            </div>
          )}

          <div className="flex gap-1 border-t border-[var(--color-border)] p-2">
            <button
              type="button"
              disabled={levels.length >= MAX_LEVELS}
              onClick={() => addPavement()}
              className="flex-1 rounded-[var(--radius-sm)] bg-[var(--color-accent)] px-2 py-1.5 text-[11px] font-semibold text-white disabled:opacity-40"
            >
              + Pavimento
            </button>
            <button
              type="button"
              disabled={levels.length <= 1}
              onClick={() => removeTopPavement()}
              className="rounded-[var(--radius-sm)] border border-[var(--color-border)] px-2 py-1.5 text-[11px] font-medium text-[var(--color-text-muted)] disabled:opacity-40"
              title="Remover pavimento superior"
            >
              −
            </button>
          </div>
        </>
      )}
    </div>
  )
}
