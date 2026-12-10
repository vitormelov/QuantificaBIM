import { Fragment, useMemo, useState, type ReactNode } from 'react'
import { registry } from '@/engine/registry'
import { pricingFor, useEditorStore } from '@/store/editorStore'
import { formatArea, formatCurrency, formatLength, formatNumber } from '@/utils/format'
import { polygonArea, polygonPerimeter } from '@/geometry/polygon'
import { getFloorProps } from '@/modules/floor'
import { getWallProps, openingGaps, openingRange, wallLength } from '@/geometry/wall'
import { getCeilingProps } from '@/modules/ceiling'
import { getOpeningProps, setOpeningGap } from '@/modules/door'
import { columnCandidates, connectFooting, footingMeasures, getFootingProps } from '@/modules/structure/footing'
import { defaultPileLayout, fitBlockToPiles, insideBy, footprintPolygon, MAX_PILES } from '@/modules/structure/footingGeometry'
import { columnMeasures } from '@/modules/structure/column'
import { beamMeasures } from '@/modules/structure/beam'
import { slabMeasures } from '@/modules/structure/slab'
import { siteMeasures, siteSides, toggleTapumeSide } from '@/modules/site'
import { NumberField, TextField, inputClass } from '@/components/ui/fields'
import { CompositionRow, costByType, TypeSplitBar } from '@/components/budget/CompositionRow'
import { CATEGORY_LABELS } from '@/data/costCatalog'
import type { ElementRecord, Vec2 } from '@/types'

type Tab = 'traits' | 'cost'

/** Right panel: the selected element's characteristics and, separately, its cost breakdown. */
export function SidePanel() {
  const [tab, setTab] = useState<Tab>('traits')

  return (
    <aside className="flex h-full w-[360px] shrink-0 flex-col border-l border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="flex border-b border-[var(--color-border)]">
        <TabButton active={tab === 'traits'} onClick={() => setTab('traits')}>
          Características
        </TabButton>
        <TabButton active={tab === 'cost'} onClick={() => setTab('cost')}>
          Custo
        </TabButton>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {tab === 'traits' ? (
          <CharacteristicsPanel onShowCost={() => setTab('cost')} />
        ) : (
          <ElementCostPanel />
        )}
      </div>
      <BudgetLink />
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

function CharacteristicsPanel({ onShowCost }: { onShowCost: () => void }) {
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
        <p>Selecione um elemento no viewport para ver suas características.</p>
        <QuickStart />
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
        <CostBadge value={costOf(selectedIds)} onClick={onShowCost} />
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

      <CostBadge value={costOf([element.id])} onClick={onShowCost} />

      {liveStats.length > 0 && (
        <div className="rounded-[var(--radius-md)] bg-[var(--color-bg)] px-3 py-2.5">
          {liveStats.map((s) => (
            <div key={s.label} className="flex justify-between gap-2 py-0.5 text-sm">
              <span className="text-[var(--color-text-muted)]">{s.label}</span>
              <span className="text-right font-medium tabular-nums">{s.value}</span>
            </div>
          ))}
        </div>
      )}

      {element.type === 'footing' && <FootingColumnLink footing={element} elements={elements} />}

      {schema.filter((field) => !field.showIf || field.showIf(element, elements)).map((field) => {
        // Elements saved before a field existed fall back to the module default (not 0).
        const value = element.props[field.key] ?? mod?.defaultProps[field.key]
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

      {isHosted && <OpeningPosition element={element} elements={elements} />}
      {element.type === 'site' && <TapumeSides site={element} />}
      {element.type === 'footing' && element.props.piles === 'sim' && <FootingPiles footing={element} />}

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

/** Connects the footing to a column of the same level (nearest first). */
/** Pile count and the position of each pile (fine adjustments), relative to the block center. */
function FootingPiles({ footing }: { footing: ElementRecord }) {
  const updateElementProps = useEditorStore((s) => s.updateElementProps)
  const f = getFootingProps(footing)
  const poly = footprintPolygon(f.shape, f.width, f.length, f.chamfer, f.rotation)
  const piles = f.pilePositions
  const small =
    'w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-white px-2 py-1 text-xs tabular-nums outline-none focus:border-[var(--color-accent)]'

  const relayout = (count: number, fit: boolean) => {
    const pilePositions = defaultPileLayout(count, f.pileDiameter, f.shape, f.rotation)
    updateElementProps(footing.id, {
      pilePositions,
      ...(fit ? fitBlockToPiles(pilePositions, f.pileDiameter, f.shape, f.rotation) : {}),
    })
  }
  const move = (i: number, axis: 0 | 1, value: number) => {
    const next = piles.map((p) => [...p] as Vec2)
    next[i][axis] = value
    updateElementProps(footing.id, { pilePositions: next })
  }

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[var(--color-text)]">Estacas</p>
        <label className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
          Quantidade
          <NumberField
            value={piles.length}
            min={1}
            max={MAX_PILES}
            step={1}
            ariaLabel="Quantidade de estacas"
            className="w-12 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-white px-1.5 py-0.5 text-right text-xs tabular-nums outline-none focus:border-[var(--color-accent)]"
            onCommit={(n) => relayout(Math.round(n), true)}
          />
        </label>
      </div>
      <p className="mb-2 text-[11px] leading-snug text-[var(--color-text-muted)]">
        Posição de cada estaca a partir do centro do bloco. Use as setas ↑↓ nos campos para ajustar de
        5 em 5 cm.
      </p>
      <div className="grid grid-cols-[auto_1fr_1fr] items-center gap-x-2 gap-y-1 text-xs">
        <span />
        <span className="text-[10px] uppercase tracking-wide text-[var(--color-text-muted)]">X (m)</span>
        <span className="text-[10px] uppercase tracking-wide text-[var(--color-text-muted)]">Y (m)</span>
        {piles.map((p, i) => {
          const ok = insideBy(p, poly, f.pileDiameter / 2)
          return (
            <Fragment key={i}>
              <span className={`whitespace-nowrap ${ok ? '' : 'font-semibold text-amber-700'}`} title={ok ? '' : 'Fora do bloco'}>
                {ok ? '' : '⚠ '}E{i + 1}
              </span>
              <NumberField value={p[0]} step={0.05} min={-10} max={10} className={small} onCommit={(v) => move(i, 0, v)} />
              <NumberField value={p[1]} step={0.05} min={-10} max={10} className={small} onCommit={(v) => move(i, 1, v)} />
            </Fragment>
          )
        })}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => relayout(piles.length, false)}
          className="rounded-[var(--radius-sm)] border border-[var(--color-border)] px-2 py-1 text-xs hover:bg-[var(--color-bg)]"
          title="Volta as estacas para o arranjo padrão (espaçamento de 3 diâmetros)"
        >
          Redistribuir
        </button>
        <button
          type="button"
          onClick={() =>
            updateElementProps(footing.id, fitBlockToPiles(piles, f.pileDiameter, f.shape, f.rotation))
          }
          className="rounded-[var(--radius-sm)] border border-[var(--color-border)] px-2 py-1 text-xs hover:bg-[var(--color-bg)]"
          title="Redimensiona o bloco para cobrir as estacas com 15cm além do raio"
        >
          Ajustar bloco às estacas
        </button>
      </div>
    </div>
  )
}

function FootingColumnLink({ footing, elements }: { footing: ElementRecord; elements: ElementRecord[] }) {
  const candidates = columnCandidates(footing, elements)
  const current = String(footing.props.columnId ?? '')
  const linked = candidates.find((c) => c.column.id === current)
  // Columns already holding another footing can't take a second one.
  const taken = new Set(
    elements.filter((e) => e.type === 'footing' && e.id !== footing.id && e.props.columnId).map((e) => e.props.columnId as string),
  )

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-3">
      <Label>Pilar conectado</Label>
      <select
        className={inputClass}
        value={linked ? current : ''}
        onChange={(e) => connectFooting(footing, e.target.value || null)}
      >
        <option value="">Nenhum</option>
        {candidates.map(({ column, distance }) => (
          <option key={column.id} value={column.id} disabled={taken.has(column.id)}>
            {column.name} — a {formatNumber(distance)} m{taken.has(column.id) ? ' (já tem sapata)' : ''}
          </option>
        ))}
      </select>
      <p className="mt-2 text-[11px] leading-snug text-[var(--color-text-muted)]">
        {linked
          ? `A sapata fica centrada sob o ${linked.column.name}, que desce até ela (arranque). Com cálice “pelo pilar”, a abertura acompanha a seção dele.`
          : candidates.length === 0
            ? 'Não há pilares neste pavimento ainda. Ao colocar um pilar sobre a sapata, eles se conectam sozinhos.'
            : 'Escolha o pilar que esta sapata sustenta: ela é centralizada sob ele e o pilar ganha o arranque até a sapata.'}
      </p>
    </div>
  )
}

/** Which sides of the lot get tapume — same switch as clicking the side in 3D. */
function TapumeSides({ site }: { site: ElementRecord }) {
  const tapumeRuleOff = useEditorStore((s) => s.budget.disabledRules.includes('tapume'))
  const sides = siteSides(site)
  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-3">
      <p className="mb-1 text-xs font-semibold text-[var(--color-text)]">Tapume por lado</p>
      <p className="mb-2 text-[11px] leading-snug text-[var(--color-text-muted)]">
        {tapumeRuleOff
          ? 'O tapume está desligado para todo o projeto (Orçamento → Assistente).'
          : 'Desmarque os lados que não precisam de tapume (ex.: muro do vizinho). Também dá para clicar no tapume, no 3D, com a ferramenta Selecionar.'}
      </p>
      <ul className="flex flex-col gap-1">
        {sides.map((side) => (
          <li key={side.index}>
            <label className="flex cursor-pointer items-center justify-between gap-2 rounded px-1 py-0.5 text-sm hover:bg-[var(--color-bg)]">
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={side.on}
                  disabled={tapumeRuleOff}
                  onChange={() => toggleTapumeSide(site, side.index)}
                  className="h-4 w-4 accent-[var(--color-accent)]"
                />
                Lado {side.index + 1}
              </span>
              <span className="tabular-nums text-[var(--color-text-muted)]">{formatLength(side.length)}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Door/window position as clear distances to the wall's two corners. */
function OpeningPosition({ element, elements }: { element: ElementRecord; elements: ElementRecord[] }) {
  const wall = elements.find((e) => e.id === element.relations.hostId)
  if (!wall) return null
  const range = openingRange(wall, elements)
  const op = getOpeningProps(element)
  const [gapStart, gapEnd] = openingGaps(op.offset * range.length, op.width, range)
  const round = (n: number) => Math.round(Math.max(0, n) * 1000) / 1000

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-3">
      <p className="mb-1 text-xs font-semibold text-[var(--color-text)]">Posição na parede</p>
      <p className="mb-2 text-[11px] leading-snug text-[var(--color-text-muted)]">
        Distância livre até cada canto. Você também pode arrastar a abertura na parede com a
        ferramenta Selecionar.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label>Até o canto inicial (m)</Label>
          <NumberField
            value={round(gapStart)}
            min={0}
            step={0.05}
            onCommit={(gap) => setOpeningGap(element, 'start', gap)}
          />
        </div>
        <div>
          <Label>Até o canto final (m)</Label>
          <NumberField
            value={round(gapEnd)}
            min={0}
            step={0.05}
            onCommit={(gap) => setOpeningGap(element, 'end', gap)}
          />
        </div>
      </div>
      <p className="mt-2 text-[11px] text-[var(--color-text-muted)]">
        Parede: {wall.name} · vão livre {formatLength(range.endFace - range.startFace)}
      </p>
    </div>
  )
}

function CostBadge({ value, onClick }: { value: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title="Ver composições e insumos"
      className="flex items-center justify-between rounded-[var(--radius-md)] bg-[var(--color-accent-soft)] px-3 py-2 text-left transition hover:brightness-95"
    >
      <span className="text-xs font-medium text-[var(--color-accent)]">Custo direto · ver composição ›</span>
      <span className="text-sm font-semibold tabular-nums text-[var(--color-accent)]">
        {formatCurrency(value)}
      </span>
    </button>
  )
}

function QuickStart() {
  const pkg = useEditorStore((s) => s.activePackage)
  return (
    <div className="rounded-[var(--radius-md)] bg-[var(--color-bg)] px-3 py-2.5 text-xs">
      <p className="mb-1 font-semibold text-[var(--color-text)]">Comece rápido</p>
      {pkg === 'terreno' ? (
        <p>
          <b>Terreno (2)</b>: dois cliques nos cantos do lote. O orçamento passa a incluir limpeza,
          tapume, placa de obra e ligações provisórias — veja na aba Custo do terreno.
        </p>
      ) : pkg === 'estrutural' ? (
        <p>
          <b>Pilar (3)</b> encaixa nos cantos das paredes; <b>Viga (4)</b> liga os pilares em
          sequência; <b>Laje (5)</b> se desenha pelos cantos; <b>Sapata (2)</b> vai sob os
          pilares. A arquitetura aparece translúcida como referência.
        </p>
      ) : (
        <p>
          Use <b>Cômodo (2)</b>: dois cliques criam piso + 4 paredes. Depois insira portas e
          janelas clicando nas paredes. O orçamento atualiza sozinho.
        </p>
      )}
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
  if (element.type === 'footing') {
    const m = footingMeasures(element, elements)
    const c = m.calice
    return [
      { label: 'B × L × h', value: `${formatNumber(m.width)} × ${formatNumber(m.length)} × ${formatNumber(m.height)} m` },
      { label: 'Concreto', value: `${formatNumber(m.concrete + (c?.concrete ?? 0), 3)} m³` },
      { label: 'Forma', value: formatArea(m.form + (c?.form ?? 0)) },
      { label: 'Aço CA-50', value: `${formatNumber(m.steel + (c?.steel ?? 0), 1)} kg` },
      { label: 'Escavação', value: `${formatNumber(m.excavation)} m³` },
      ...(c
        ? [
            { label: 'Cálice: abertura', value: `${formatNumber(c.innerB)} × ${formatNumber(c.innerL)} m` },
            { label: 'Cálice: externo', value: `${formatNumber(c.outerB)} × ${formatNumber(c.outerL)} × ${formatNumber(c.height)} m` },
          ]
        : []),
    ]
  }
  if (element.type === 'column') {
    const m = columnMeasures(element, elements)
    return [
      { label: 'Seção', value: `${formatNumber(m.width)} × ${formatNumber(m.depth)} m` },
      { label: 'Altura', value: formatLength(m.height) },
      ...(m.arranque > 0
        ? [
            { label: `Arranque até ${m.footing?.name ?? 'a sapata'}`, value: formatLength(m.arranque) },
            { label: 'Comprimento total', value: formatLength(m.totalHeight) },
          ]
        : []),
      { label: 'Concreto', value: `${formatNumber(m.concrete, 3)} m³` },
      { label: 'Forma', value: formatArea(m.form) },
      { label: 'Aço CA-50', value: `${formatNumber(m.steel, 1)} kg` },
    ]
  }
  if (element.type === 'beam') {
    const m = beamMeasures(element)
    return [
      { label: 'Vão', value: formatLength(m.length) },
      { label: 'Seção', value: `${formatNumber(m.width)} × ${formatNumber(m.height)} m` },
      { label: 'Concreto', value: `${formatNumber(m.concrete, 3)} m³` },
      { label: 'Forma', value: formatArea(m.form) },
      { label: 'Aço CA-50', value: `${formatNumber(m.steel, 1)} kg` },
    ]
  }
  if (element.type === 'site') {
    const m = siteMeasures(element)
    return [
      { label: 'Área do terreno', value: formatArea(m.area) },
      { label: 'Perímetro (divisas)', value: formatLength(m.perimeter) },
      { label: 'Tapume', value: `${formatLength(m.tapumeLength)} × ${formatNumber(m.tapumeHeight)} m` },
    ]
  }
  if (element.type === 'slab') {
    const m = slabMeasures(element)
    return [
      { label: 'Área', value: formatArea(m.area) },
      { label: 'Perímetro', value: formatLength(m.perimeter) },
      ...(m.ribbed
        ? [{ label: 'Espessura média equivalente', value: `${formatNumber(m.concretePerM2 * 100, 1)} cm` }]
        : []),
      { label: m.precast ? 'Concreto (capa)' : 'Concreto', value: `${formatNumber(m.concrete, 3)} m³` },
      { label: 'Aço', value: `${formatNumber(m.steel, 1)} kg` },
    ]
  }
  return []
}

/** Cost tab: compositions of the selected element(s), each expandable into its insumos. */
function ElementCostPanel() {
  const selectedIds = useEditorStore((s) => s.selectedIds)
  const elements = useEditorStore((s) => s.elements)
  const lineItems = useEditorStore((s) => s.summary.lineItems)
  const catalog = useEditorStore((s) => pricingFor(s.budget))

  const selected = elements.filter((e) => selectedIds.includes(e.id))
  const lines = useMemo(
    () => lineItems.filter((l) => l.elementId && selectedIds.includes(l.elementId)),
    [lineItems, selectedIds],
  )
  const split = useMemo(() => costByType(lines, catalog), [lines, catalog])
  const total = lines.reduce((a, l) => a + l.subtotal, 0)

  if (selected.length === 0) {
    return (
      <div className="flex flex-col gap-3 text-sm leading-relaxed text-[var(--color-text-muted)]">
        <p>Selecione um elemento para ver quanto ele custa e do que esse custo é feito.</p>
        <p className="text-xs">
          Cada serviço (composição) abre em insumos: materiais, mão de obra e equipamentos. O
          orçamento geral da obra fica no pacote <b>Orçamento</b>, no topo.
        </p>
      </div>
    )
  }

  const single = selected.length === 1 ? selected[0] : undefined
  const mod = single ? registry.get(single.type) : undefined

  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="text-sm font-semibold">{single ? single.name : `${selected.length} elementos`}</p>
        {mod && <p className="text-xs text-[var(--color-text-muted)]">{mod.label}</p>}
      </div>

      <div className="rounded-[var(--radius-md)] bg-[var(--color-accent-soft)] px-3 py-2.5">
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-medium text-[var(--color-accent)]">Custo direto</span>
          <span className="text-lg font-bold tabular-nums text-[var(--color-accent)]">
            {formatCurrency(total)}
          </span>
        </div>
        {lines.length > 0 && (
          <div className="mt-2">
            <TypeSplitBar split={split} />
          </div>
        )}
      </div>

      {lines.length === 0 ? (
        <p className="text-sm text-[var(--color-text-muted)]">Esse elemento ainda não gera custo.</p>
      ) : (
        <>
          <p className="text-xs text-[var(--color-text-muted)]">
            {lines.length} composição(ões) · clique para abrir os insumos
          </p>
          {lines.map((line, i) => (
            <div key={`${line.elementId}-${line.code}-${i}`}>
              {!single && (
                <p className="mb-1 text-[11px] text-[var(--color-text-muted)]">
                  {elements.find((e) => e.id === line.elementId)?.name} ·{' '}
                  {CATEGORY_LABELS[line.category] ?? line.category}
                </p>
              )}
              <CompositionRow item={line} catalog={catalog} compact />
            </div>
          ))}
        </>
      )}
    </div>
  )
}

/** The overall total stays one click away, but lives in its own workspace. */
function BudgetLink() {
  const total = useEditorStore((s) => s.summary.estimatedTotal)
  const setActivePackage = useEditorStore((s) => s.setActivePackage)
  return (
    <button
      type="button"
      onClick={() => setActivePackage('orcamento')}
      className="flex items-center justify-between border-t border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-left transition hover:bg-[var(--color-accent-soft)]"
    >
      <span className="text-sm text-[var(--color-text-muted)]">Orçamento da obra ›</span>
      <span className="text-base font-bold tabular-nums text-[var(--color-accent)]">
        {formatCurrency(total)}
      </span>
    </button>
  )
}
