import { useMemo, useState, type ReactNode } from 'react'
import { registry } from '@/engine/registry'
import { groupBudget } from '@/engine/budget'
import { useEditorStore } from '@/store/editorStore'
import { formatArea, formatCurrency, formatLength, formatNumber } from '@/utils/format'
import { polygonArea, polygonPerimeter } from '@/geometry/polygon'
import { getFloorProps } from '@/modules/floor'
import { getWallProps, wallLength } from '@/geometry/wall'
import { getCeilingProps } from '@/modules/ceiling'
import { getOpeningProps } from '@/modules/door'
import { NumberField, TextField, inputClass } from '@/components/ui/fields'
import { BudgetReport } from '@/components/layout/BudgetReport'
import type { ElementRecord } from '@/types'

type Tab = 'props' | 'budget'

export function SidePanel() {
  const [tab, setTab] = useState<Tab>('props')
  const [reportOpen, setReportOpen] = useState(false)

  return (
    <aside className="flex h-full w-[340px] shrink-0 flex-col border-l border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="flex border-b border-[var(--color-border)]">
        <TabButton active={tab === 'props'} onClick={() => setTab('props')}>
          Propriedades
        </TabButton>
        <TabButton active={tab === 'budget'} onClick={() => setTab('budget')}>
          Orçamento
        </TabButton>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {tab === 'props' ? <PropertiesPanel /> : <BudgetPanel />}
      </div>
      <SummaryFooter onOpenReport={() => setReportOpen(true)} />
      {reportOpen && <BudgetReport onClose={() => setReportOpen(false)} />}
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

function Label({ children }: { children: ReactNode }) {
  return (
    <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">
      {children}
    </label>
  )
}

function PropertiesPanel() {
  const selectedIds = useEditorStore((s) => s.selectedIds)
  const elements = useEditorStore((s) => s.elements)
  const levels = useEditorStore((s) => s.levels)
  const lineItems = useEditorStore((s) => s.summary.lineItems)
  const updateElementProps = useEditorStore((s) => s.updateElementProps)
  const updateElement = useEditorStore((s) => s.updateElement)
  const updateElementPlacement = useEditorStore((s) => s.updateElementPlacement)
  const deleteSelected = useEditorStore((s) => s.deleteSelected)

  const selected = elements.filter((e) => selectedIds.includes(e.id))
  const element = selected.length === 1 ? selected[0] : undefined
  const liveStats = useMemo(
    () => (element ? computeLiveStats(element, elements) : []),
    [element, elements],
  )

  const costOf = (ids: string[]) =>
    lineItems.filter((i) => i.elementId && ids.includes(i.elementId)).reduce((a, i) => a + i.subtotal, 0)

  if (selected.length === 0) {
    return (
      <div className="flex flex-col gap-3 text-sm leading-relaxed text-[var(--color-text-muted)]">
        <p>Selecione um elemento no viewport para editar suas propriedades.</p>
        <div className="rounded-[var(--radius-md)] bg-[var(--color-bg)] px-3 py-2.5 text-xs">
          <p className="mb-1 font-semibold text-[var(--color-text)]">Comece rápido</p>
          <p>
            Use <b>Cômodo (2)</b>: dois cliques criam piso + 4 paredes. Depois insira portas e
            janelas clicando nas paredes. O orçamento atualiza sozinho.
          </p>
        </div>
      </div>
    )
  }

  if (!element) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm font-semibold">{selected.length} elementos selecionados</p>
        <ul className="text-sm text-[var(--color-text-muted)]">
          {selected.map((e) => (
            <li key={e.id}>{e.name}</li>
          ))}
        </ul>
        <CostBadge value={costOf(selectedIds)} />
        <button
          type="button"
          onClick={deleteSelected}
          className="rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2 text-sm text-[var(--color-danger)] hover:bg-red-50"
        >
          Apagar seleção
        </button>
      </div>
    )
  }

  const mod = registry.get(element.type)
  const schema = mod?.propertiesSchema ?? []
  const placement = element.placement ?? { levelId: levels[0]?.id ?? '', offset: 0 }
  const level = levels.find((l) => l.id === placement.levelId)
  const worldElev = (level?.elevation ?? 0) + (placement.offset ?? 0)
  const isHosted = Boolean(element.relations.hostId)

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Label>Nome</Label>
        <TextField value={element.name} onCommit={(name) => updateElement(element.id, { name })} />
        <p className="mt-1 text-xs text-[var(--color-text-muted)]">{mod?.label ?? element.type}</p>
      </div>

      <CostBadge value={costOf([element.id])} />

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
            <Label>
              {field.label}
              {field.unit ? ` (${field.unit})` : ''}
            </Label>
            {field.type === 'select' ? (
              <select
                className={inputClass}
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
              <NumberField
                value={Number(value ?? 0)}
                min={field.min}
                max={field.max}
                step={field.step ?? 0.01}
                onCommit={(n) => updateElementProps(element.id, { [field.key]: n })}
              />
            )}
          </div>
        )
      })}

      {!isHosted && (
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-3">
          <p className="mb-2 text-xs font-semibold text-[var(--color-text)]">Pavimento</p>
          <Label>Nível</Label>
          <select
            className={`${inputClass} mb-3`}
            value={placement.levelId}
            onChange={(e) => updateElementPlacement(element.id, { levelId: e.target.value })}
          >
            {levels.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name} ({formatNumber(l.elevation)} m)
              </option>
            ))}
          </select>
          <Label>Offset do nível (m)</Label>
          <NumberField
            value={placement.offset ?? 0}
            step={0.05}
            min={-5}
            max={10}
            onCommit={(offset) => updateElementPlacement(element.id, { offset })}
          />
          <p className="mt-2 text-[11px] text-[var(--color-text-muted)]">
            Elevação absoluta: {formatNumber(worldElev)} m
          </p>
        </div>
      )}

      <button
        type="button"
        onClick={deleteSelected}
        className="rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2 text-sm text-[var(--color-danger)] transition hover:bg-red-50"
      >
        Apagar {mod?.label.toLowerCase() ?? 'elemento'}
      </button>
    </div>
  )
}

function CostBadge({ value }: { value: number }) {
  return (
    <div className="flex items-center justify-between rounded-[var(--radius-md)] bg-[var(--color-accent-soft)] px-3 py-2">
      <span className="text-xs font-medium text-[var(--color-accent)]">Custo direto do elemento</span>
      <span className="text-sm font-semibold tabular-nums text-[var(--color-accent)]">
        {formatCurrency(value)}
      </span>
    </div>
  )
}

function computeLiveStats(element: ElementRecord, elements: ElementRecord[]) {
  if (element.type === 'floor') {
    const f = getFloorProps(element)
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
    const w = getWallProps(element)
    const len = wallLength(w.start, w.end)
    const openings = elements.filter((e) => e.relations.hostId === element.id)
    const openingArea = openings.reduce(
      (a, o) => a + getOpeningProps(o).width * getOpeningProps(o).height,
      0,
    )
    const net = Math.max(0, len * w.height - openingArea)
    return [
      { label: 'Comprimento', value: formatLength(len) },
      { label: 'Área bruta', value: formatArea(len * w.height) },
      { label: `Vãos (${openings.length})`, value: `− ${formatArea(openingArea)}` },
      { label: 'Área líquida', value: formatArea(net) },
      { label: 'Volume', value: `${formatNumber(net * w.thickness)} m³` },
    ]
  }
  if (element.type === 'ceiling') {
    const c = getCeilingProps(element)
    return [{ label: 'Área', value: formatArea(polygonArea(c.vertices)) }]
  }
  if (element.type === 'door' || element.type === 'window') {
    const o = getOpeningProps(element)
    return [
      { label: 'Largura', value: formatLength(o.width) },
      { label: 'Altura', value: formatLength(o.height) },
      { label: 'Área', value: formatArea(o.width * o.height) },
    ]
  }
  return []
}

function BudgetPanel() {
  const lineItems = useEditorStore((s) => s.summary.lineItems)
  const overrides = useEditorStore((s) => s.budget.priceOverrides)
  const setPriceOverride = useEditorStore((s) => s.setPriceOverride)
  const [editing, setEditing] = useState<string | null>(null)
  const [collapsed, setCollapsed] = useState<string[]>([])

  const groups = useMemo(() => groupBudget(lineItems), [lineItems])

  if (groups.length === 0) {
    return (
      <p className="text-sm text-[var(--color-text-muted)]">
        Desenhe elementos para ver quantitativos e orçamento em tempo real.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs text-[var(--color-text-muted)]">
        Clique no preço unitário para ajustá-lo a este projeto.
      </p>
      {groups.map((group) => {
        const isCollapsed = collapsed.includes(group.category)
        return (
          <section key={group.category}>
            <button
              type="button"
              onClick={() =>
                setCollapsed((c) =>
                  isCollapsed ? c.filter((x) => x !== group.category) : [...c, group.category],
                )
              }
              className="mb-2 flex w-full items-center justify-between text-left"
            >
              <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                {isCollapsed ? '▸' : '▾'} {group.label}
              </span>
              <span className="text-sm font-semibold tabular-nums">
                {formatCurrency(group.subtotal)}
              </span>
            </button>
            {!isCollapsed && (
              <div className="flex flex-col gap-2">
                {group.items.map((item) => {
                  const key = `${group.category}|${item.code}`
                  const overridden = overrides[item.code] != null
                  return (
                    <div
                      key={key}
                      className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[var(--color-accent)]">{item.code}</p>
                          <p className="mt-0.5 text-sm leading-snug">{item.description}</p>
                        </div>
                        <p className="shrink-0 text-sm font-semibold tabular-nums">
                          {formatCurrency(item.subtotal)}
                        </p>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2 text-xs text-[var(--color-text-muted)]">
                        <span className="tabular-nums">
                          {formatNumber(item.quantity)} {item.unit}
                        </span>
                        {editing === key ? (
                          // onBlur bubbles after the field commits, so this also closes on "no change".
                          <span className="flex items-center gap-1" onBlur={() => setEditing(null)}>
                            R$
                            <NumberField
                              value={item.unitPrice}
                              min={0}
                              step={0.1}
                              ariaLabel={`Preço unitário ${item.code}`}
                              autoFocus
                              className="w-20 rounded-[var(--radius-sm)] border border-[var(--color-accent)] px-1.5 py-0.5 text-right text-xs tabular-nums outline-none"
                              onCommit={(n) => setPriceOverride(item.code, n)}
                            />
                            /{item.unit}
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5">
                            {overridden && (
                              <button
                                type="button"
                                title={`Voltar ao preço do catálogo (${formatCurrency(item.basePrice ?? 0)})`}
                                onClick={() => setPriceOverride(item.code, null)}
                                className="rounded bg-amber-50 px-1 text-[10px] font-medium text-amber-700 hover:bg-amber-100"
                              >
                                editado ↺
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setEditing(key)}
                              className="tabular-nums underline decoration-dotted underline-offset-2 hover:text-[var(--color-text)]"
                            >
                              {formatCurrency(item.unitPrice)}/{item.unit}
                            </button>
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}

function SummaryFooter({ onOpenReport }: { onOpenReport: () => void }) {
  const summary = useEditorStore((s) => s.summary)
  const bdi = useEditorStore((s) => s.budget.bdi)
  const setBdi = useEditorStore((s) => s.setBdi)

  return (
    <div className="border-t border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3">
      <div className="grid grid-cols-2 gap-x-4">
        <Row label="Pisos" value={formatArea(summary.floorsArea)} />
        <Row label="Paredes" value={formatArea(summary.wallsArea)} />
        <Row label="Forros" value={formatArea(summary.ceilingsArea)} />
        <Row label="Rodapés" value={formatLength(summary.skirtingLength)} />
        <Row label="Portas" value={String(summary.doorsCount)} />
        <Row label="Janelas" value={String(summary.windowsCount)} />
      </div>
      <div className="mt-2 border-t border-[var(--color-border)] pt-2">
        <Row label="Custo direto" value={formatCurrency(summary.directTotal)} />
        <div className="flex items-center justify-between py-0.5 text-sm">
          <span className="flex items-center gap-1.5 text-[var(--color-text-muted)]">
            BDI
            <NumberField
              value={bdi}
              min={0}
              max={100}
              step={0.5}
              ariaLabel="BDI em porcentagem"
              className="w-14 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-white px-1.5 py-0.5 text-right text-xs tabular-nums outline-none focus:border-[var(--color-accent)]"
              onCommit={setBdi}
            />
            %
          </span>
          <span className="font-medium tabular-nums">{formatCurrency(summary.bdiValue)}</span>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between border-t border-[var(--color-border)] pt-2">
        <span className="text-sm font-semibold">Valor estimado</span>
        <span className="text-base font-bold tabular-nums text-[var(--color-accent)]">
          {formatCurrency(summary.estimatedTotal)}
        </span>
      </div>
      <button
        type="button"
        onClick={onOpenReport}
        disabled={summary.lineItems.length === 0}
        className="mt-3 w-full rounded-[var(--radius-md)] bg-[var(--color-accent)] py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-40"
      >
        Relatório do orçamento
      </button>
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
