import { useMemo, useState, type ReactNode } from 'react'
import { registry } from '@/engine/registry'
import { useEditorStore } from '@/store/editorStore'
import { formatArea, formatCurrency, formatLength, formatNumber } from '@/utils/format'
import { polygonArea, polygonPerimeter } from '@/geometry/polygon'
import { getFloorProps } from '@/modules/floor'
import { getWallProps, wallLength } from '@/geometry/wall'
import { getCeilingProps } from '@/modules/ceiling'
import { getOpeningProps } from '@/modules/door'

export function SidePanel() {
  const [tab, setTab] = useState<'props' | 'qty'>('props')

  return (
    <aside className="flex h-full w-[320px] shrink-0 flex-col border-l border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="flex border-b border-[var(--color-border)]">
        <TabButton active={tab === 'props'} onClick={() => setTab('props')}>
          Propriedades
        </TabButton>
        <TabButton active={tab === 'qty'} onClick={() => setTab('qty')}>
          Quantitativos
        </TabButton>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {tab === 'props' ? <PropertiesPanel /> : <QuantitiesPanel />}
      </div>
      <SummaryFooter />
    </aside>
  )
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 py-3 text-sm font-medium transition-colors duration-[var(--transition)] ${
        active
          ? 'border-b-2 border-[var(--color-accent)] text-[var(--color-text)]'
          : 'border-b-2 border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
      }`}
    >
      {children}
    </button>
  )
}

function PropertiesPanel() {
  const selectedIds = useEditorStore((s) => s.selectedIds)
  const elements = useEditorStore((s) => s.elements)
  const levels = useEditorStore((s) => s.levels)
  const updateElementProps = useEditorStore((s) => s.updateElementProps)
  const updateElement = useEditorStore((s) => s.updateElement)
  const updateElementPlacement = useEditorStore((s) => s.updateElementPlacement)

  const element = elements.find((e) => e.id === selectedIds[0])
  const liveStats = useMemo(
    () => (element ? computeLiveStats(element) : []),
    [element],
  )

  if (!element) {
    return (
      <p className="text-sm leading-relaxed text-[var(--color-text-muted)]">
        Selecione um elemento no viewport para editar suas propriedades.
      </p>
    )
  }

  const mod = registry.get(element.type)
  const schema = mod?.propertiesSchema ?? []
  const placement = element.placement ?? { levelId: levels[0]?.id ?? '', offset: 0 }
  const level = levels.find((l) => l.id === placement.levelId)
  const worldElev = (level?.elevation ?? 0) + (placement.offset ?? 0)

  return (
    <div className="flex flex-col gap-4">
      <div>
        <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">
          Nome
        </label>
        <input
          className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-white px-3 py-2 text-sm outline-none transition focus:border-[var(--color-accent)]"
          value={element.name}
          onChange={(e) => updateElement(element.id, { name: e.target.value })}
        />
        <p className="mt-1 text-xs text-[var(--color-text-muted)]">{mod?.label ?? element.type}</p>
      </div>

      <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-3">
        <p className="mb-2 text-xs font-semibold text-[var(--color-text)]">Pavimento</p>
        <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">
          Nível
        </label>
        <select
          className="mb-3 w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
          value={placement.levelId}
          onChange={(e) =>
            updateElementPlacement(element.id, { levelId: e.target.value })
          }
        >
          {levels.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name} ({formatNumber(l.elevation)} m)
            </option>
          ))}
        </select>
        <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">
          Offset do nível (m)
        </label>
        <input
          type="number"
          step={0.05}
          className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
          value={placement.offset ?? 0}
          onChange={(e) =>
            updateElementPlacement(element.id, {
              offset: Number(e.target.value) || 0,
            })
          }
        />
        <p className="mt-2 text-[11px] text-[var(--color-text-muted)]">
          Elevação absoluta: {formatNumber(worldElev)} m
        </p>
      </div>

      {liveStats.length > 0 && (
        <div className="rounded-[var(--radius-md)] bg-[var(--color-bg)] px-3 py-2.5">
          {liveStats.map((s) => (
            <div key={s.label} className="flex justify-between py-0.5 text-sm">
              <span className="text-[var(--color-text-muted)]">{s.label}</span>
              <span className="font-medium tabular-nums">{s.value}</span>
            </div>
          ))}
        </div>
      )}

      {schema.map((field) => {
        const value = element.props[field.key]
        return (
          <div key={field.key}>
            <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">
              {field.label}
              {field.unit ? ` (${field.unit})` : ''}
            </label>
            {field.type === 'select' ? (
              <select
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
                value={String(value ?? '')}
                onChange={(e) =>
                  updateElementProps(element.id, { [field.key]: e.target.value })
                }
              >
                {field.options?.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ) : field.type === 'color' ? (
              <input
                type="color"
                className="h-9 w-full cursor-pointer rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-white"
                value={String(value ?? '#cccccc')}
                onChange={(e) =>
                  updateElementProps(element.id, { [field.key]: e.target.value })
                }
              />
            ) : (
              <input
                type="number"
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
                value={Number(value ?? 0)}
                min={field.min}
                max={field.max}
                step={field.step ?? 0.01}
                onChange={(e) =>
                  updateElementProps(element.id, {
                    [field.key]: Number(e.target.value),
                  })
                }
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

function computeLiveStats(element: { type: string; props: Record<string, unknown>; id: string }) {
  if (element.type === 'floor') {
    const f = getFloorProps(element as never)
    return [
      { label: 'Área', value: formatArea(polygonArea(f.vertices)) },
      { label: 'Perímetro', value: formatLength(polygonPerimeter(f.vertices)) },
      {
        label: 'Volume',
        value: `${formatNumber(polygonArea(f.vertices) * f.thickness)} m³`,
      },
    ]
  }
  if (element.type === 'wall') {
    const w = getWallProps(element as never)
    const len = wallLength(w.start, w.end)
    return [
      { label: 'Comprimento', value: formatLength(len) },
      { label: 'Área', value: formatArea(len * w.height) },
      { label: 'Volume', value: `${formatNumber(len * w.height * w.thickness)} m³` },
    ]
  }
  if (element.type === 'ceiling') {
    const c = getCeilingProps(element as never)
    return [{ label: 'Área', value: formatArea(polygonArea(c.vertices)) }]
  }
  if (element.type === 'door' || element.type === 'window') {
    const o = getOpeningProps(element as never)
    return [
      { label: 'Largura', value: formatLength(o.width) },
      { label: 'Altura', value: formatLength(o.height) },
      { label: 'Área', value: formatArea(o.width * o.height) },
    ]
  }
  return []
}

function QuantitiesPanel() {
  const summary = useEditorStore((s) => s.summary)

  const grouped = useMemo(() => {
    const map = new Map<string, typeof summary.lineItems>()
    for (const item of summary.lineItems) {
      const list = map.get(item.code) ?? []
      const existing = list[0]
      if (existing) {
        existing.quantity += item.quantity
        existing.subtotal += item.subtotal
      } else {
        list.push({ ...item })
        map.set(item.code, list)
      }
    }
    return Array.from(map.values()).map((v) => v[0])
  }, [summary.lineItems])

  if (grouped.length === 0) {
    return (
      <p className="text-sm text-[var(--color-text-muted)]">
        Desenhe elementos para ver quantitativos e orçamento em tempo real.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {grouped.map((item) => (
        <div
          key={item.code}
          className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-[var(--color-accent)]">{item.code}</p>
              <p className="mt-0.5 text-sm leading-snug">{item.description}</p>
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">{item.origin}</p>
            </div>
            <p className="shrink-0 text-sm font-semibold tabular-nums">
              {formatCurrency(item.subtotal)}
            </p>
          </div>
          <div className="mt-2 flex justify-between text-xs text-[var(--color-text-muted)]">
            <span>
              {formatNumber(item.quantity)} {item.unit}
            </span>
            <span>
              {formatCurrency(item.unitPrice)}/{item.unit}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}

function SummaryFooter() {
  const summary = useEditorStore((s) => s.summary)

  return (
    <div className="border-t border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3">
      <Row label="Pisos" value={formatArea(summary.floorsArea)} />
      <Row label="Paredes" value={formatArea(summary.wallsArea)} />
      <Row label="Forros" value={formatArea(summary.ceilingsArea)} />
      <Row label="Rodapés" value={formatLength(summary.skirtingLength)} />
      <div className="mt-2 flex items-center justify-between border-t border-[var(--color-border)] pt-2">
        <span className="text-sm font-semibold">Valor estimado</span>
        <span className="text-base font-bold tabular-nums text-[var(--color-accent)]">
          {formatCurrency(summary.estimatedTotal)}
        </span>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-0.5 text-sm">
      <span className="text-[var(--color-text-muted)]">{label}</span>
      <span className="font-medium tabular-nums">{value}</span>
    </div>
  )
}
