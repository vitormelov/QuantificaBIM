import { useEditorStore } from '@/store/editorStore'
import { MAX_LEVELS } from '@/utils/levels'
import { formatNumber } from '@/utils/format'

export function LevelsBar() {
  const levels = useEditorStore((s) => s.levels)
  const activeLevelId = useEditorStore((s) => s.activeLevelId)
  const setActiveLevelId = useEditorStore((s) => s.setActiveLevelId)
  const addPavement = useEditorStore((s) => s.addPavement)
  const removeTopPavement = useEditorStore((s) => s.removeTopPavement)
  const updateLevel = useEditorStore((s) => s.updateLevel)

  const sorted = [...levels].sort((a, b) => b.index - a.index)
  const active = levels.find((l) => l.id === activeLevelId)

  return (
    <div className="pointer-events-auto absolute left-4 top-4 z-20 flex max-h-[min(70vh,420px)] w-[200px] flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-white/95 shadow-[var(--shadow-md)] backdrop-blur">
      <div className="border-b border-[var(--color-border)] px-3 py-2">
        <p className="text-xs font-semibold tracking-tight">Pavimentos</p>
        <p className="text-[10px] text-[var(--color-text-muted)]">
          {levels.length}/{MAX_LEVELS} · ativo: {active?.name ?? '—'}
        </p>
      </div>

      <ul className="min-h-0 flex-1 overflow-y-auto py-1">
        {sorted.map((level) => {
          const isActive = level.id === activeLevelId
          return (
            <li key={level.id}>
              <button
                type="button"
                onClick={() => setActiveLevelId(level.id)}
                className={`flex w-full flex-col gap-0.5 px-3 py-2 text-left transition ${
                  isActive
                    ? 'bg-[var(--color-accent-soft)]'
                    : 'hover:bg-[var(--color-bg)]'
                }`}
              >
                <span
                  className={`text-xs font-medium ${
                    isActive ? 'text-[var(--color-accent)]' : 'text-[var(--color-text)]'
                  }`}
                >
                  {level.name}
                </span>
                <span className="text-[10px] tabular-nums text-[var(--color-text-muted)]">
                  elev. {formatNumber(level.elevation)} m · h {formatNumber(level.height)} m
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      {active && (
        <div className="space-y-2 border-t border-[var(--color-border)] px-3 py-2">
          <label className="block text-[10px] font-medium text-[var(--color-text-muted)]">
            Altura do pavimento (m)
            <input
              type="number"
              min={2.4}
              max={6}
              step={0.05}
              value={active.height}
              onChange={(e) =>
                updateLevel(active.id, { height: Number(e.target.value) || 3 })
              }
              className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] px-2 py-1 text-xs outline-none focus:border-[var(--color-accent)]"
            />
          </label>
          {active.index === 0 && (
            <label className="block text-[10px] font-medium text-[var(--color-text-muted)]">
              Elevação do térreo (m)
              <input
                type="number"
                step={0.05}
                value={active.elevation}
                onChange={(e) =>
                  updateLevel(active.id, { elevation: Number(e.target.value) || 0 })
                }
                className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] px-2 py-1 text-xs outline-none focus:border-[var(--color-accent)]"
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
    </div>
  )
}
