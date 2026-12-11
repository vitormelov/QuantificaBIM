import type { ElementRecord } from '@/types'
import { useEditorStore } from '@/store/editorStore'
import {
  addBeamsBetween,
  addFootingsUnder,
  addSlabOver,
  connectionsOf,
} from '@/modules/structure/connections'

const STRUCTURAL = new Set(['column', 'beam', 'slab', 'footing'])

const card = 'rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-3'
const hint = 'mb-2 text-[11px] leading-snug text-[var(--color-text-muted)]'
const action =
  'rounded-[var(--radius-sm)] border border-[var(--color-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-text)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]'

function Chips({ label, items }: { label: string; items: ElementRecord[] }) {
  const selectOne = useEditorStore((s) => s.selectOne)
  return (
    <div className="flex flex-wrap items-center gap-1 py-0.5 text-xs">
      <span className="w-14 shrink-0 text-[var(--color-text-muted)]">{label}</span>
      {items.length === 0 ? (
        <span className="text-[var(--color-text-muted)]">—</span>
      ) : (
        items.map((e) => (
          <button
            key={e.id}
            type="button"
            onClick={() => selectOne(e.id)}
            className="rounded-full bg-[var(--color-accent-soft)] px-2 py-0.5 text-[var(--color-accent)] hover:underline"
          >
            {e.name}
          </button>
        ))
      )}
    </div>
  )
}

/** What a structural element is connected to, plus one-click ways to connect it. */
export function ConnectionsCard({ element, elements }: { element: ElementRecord; elements: ElementRecord[] }) {
  if (!STRUCTURAL.has(element.type)) return null
  const c = connectionsOf(element, elements)
  return (
    <div className={card}>
      <p className="mb-1 text-xs font-semibold text-[var(--color-text)]">Conexões</p>
      <p className={hint}>
        Peças que se encostam ficam conectadas e se movem juntas: arraste o pilar e a sapata, as pontas das
        vigas e os cantos das lajes vão junto.
      </p>
      {element.type === 'column' && (
        <>
          <Chips label="Fundação" items={c.footing ? [c.footing] : []} />
          {c.piles.length > 0 && <Chips label="Estacas" items={c.piles} />}
          <Chips label="Vigas" items={c.beams} />
          <Chips label="Lajes" items={c.slabs} />
          {!c.footing && (
            <button type="button" className={`${action} mt-2 w-full`} onClick={() => addFootingsUnder([element])}>
              + Criar fundação embaixo
            </button>
          )}
        </>
      )}
      {element.type === 'footing' && (
        <>
          <Chips label="Pilar" items={c.column ? [c.column] : []} />
          {c.piles.length > 0 && <Chips label="Estacas" items={c.piles} />}
        </>
      )}
      {element.type === 'beam' && (
        <>
          <Chips label="Apoios" items={c.columns} />
          <Chips label="Lajes" items={c.slabs} />
          {c.columns.length < 2 && (
            <p className="mt-1 text-[11px] text-[var(--color-warning,#b45309)]">
              {c.columns.length === 0 ? 'Nenhuma ponta' : 'Só uma ponta'} apoiada em pilar.
            </p>
          )}
        </>
      )}
      {element.type === 'slab' && (
        <>
          <Chips label="Pilares" items={c.columns} />
          <Chips label="Vigas" items={c.beams} />
        </>
      )}
    </div>
  )
}

/** Several columns selected: build the structure around them in one click each. */
export function ColumnsBatchCard({ selected }: { selected: ElementRecord[] }) {
  const columns = selected.filter((e) => e.type === 'column')
  if (columns.length < 2) return null
  return (
    <div className={card}>
      <p className="mb-1 text-xs font-semibold text-[var(--color-text)]">Conectar {columns.length} pilares</p>
      <p className={hint}>
        Cria as peças já conectadas aos pilares. As vigas ligam pilares vizinhos alinhados (mesmo X ou mesmo Y);
        a laje cobre o contorno dos pilares.
      </p>
      <div className="flex flex-col gap-1.5">
        <button type="button" className={action} onClick={() => addBeamsBetween(columns)}>
          Vigas entre os pilares
        </button>
        <button type="button" className={action} onClick={() => addSlabOver(columns)}>
          Laje sobre os pilares
        </button>
        <button type="button" className={action} onClick={() => addFootingsUnder(columns)}>
          Fundação sob cada pilar
        </button>
      </div>
    </div>
  )
}
