import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authService } from '@/services/auth'
import { createProjectMeta, projectService } from '@/services/projects'
import type { ProjectMeta } from '@/types'
import { useEditorStore } from '@/store/editorStore'
import { useRequireUser } from '@/hooks/useRequireUser'
import { formatArea, formatCurrency } from '@/utils/format'

export function ProjectsPage() {
  const navigate = useNavigate()
  const { user, ready } = useRequireUser()
  const setUser = useEditorStore((s) => s.setUser)
  const [projects, setProjects] = useState<ProjectMeta[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    name: '',
    client: '',
    city: '',
    state: '',
    notes: '',
  })

  useEffect(() => {
    if (!ready || !user) return
    let cancelled = false
    void (async () => {
      setLoading(true)
      try {
        const list = await projectService.listByOwner(user.uid)
        if (!cancelled) setProjects(list)
      } catch (err) {
        console.error('[projects] list failed', err)
        if (!cancelled) setError('Não foi possível carregar os projetos')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [ready, user])

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (!user || !form.name.trim()) return
    setCreating(true)
    setError('')
    try {
      const meta = createProjectMeta({
        name: form.name.trim(),
        client: form.client.trim(),
        city: form.city.trim(),
        state: form.state.trim().toUpperCase(),
        notes: form.notes,
        ownerId: user.uid,
      })
      const project = await projectService.create(meta)
      navigate(`/editor/${project.meta.id}`)
    } catch (err) {
      console.error('[projects] create failed', err)
      setError('Não foi possível criar o projeto')
      setCreating(false)
    }
  }

  async function handleDuplicate(id: string) {
    if (!user) return
    const copy = await projectService.duplicate(id, user.uid)
    if (copy) setProjects((prev) => [copy.meta, ...prev])
  }

  async function handleDelete(p: ProjectMeta) {
    if (!confirm(`Excluir o projeto "${p.name}"? Essa ação não pode ser desfeita.`)) return
    await projectService.remove(p.id)
    setProjects((prev) => prev.filter((x) => x.id !== p.id))
  }

  async function handleSignOut() {
    await authService.signOut()
    setUser(null)
    navigate('/login')
  }

  return (
    <div className="min-h-full bg-[var(--color-bg)]">
      <header className="border-b border-[var(--color-border)] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <h1 className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight">
            QuantificaBIM
          </h1>
          <div className="flex items-center gap-3 text-sm text-[var(--color-text-muted)]">
            <span className="hidden sm:inline">{user?.email}</span>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="rounded-[var(--radius-sm)] px-2 py-1 hover:bg-[var(--color-bg)]"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-8 px-6 py-10 lg:grid-cols-[1fr_320px]">
        <section>
          <h2 className="text-lg font-semibold">Seus projetos</h2>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">
            Abra um projeto ou crie um novo. Tudo é salvo automaticamente.
          </p>
          {error && <p className="mt-4 text-sm text-[var(--color-danger)]">{error}</p>}

          {loading ? (
            <p className="mt-8 text-sm text-[var(--color-text-muted)]">Carregando…</p>
          ) : projects.length === 0 ? (
            <p className="mt-8 rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] px-6 py-10 text-center text-sm text-[var(--color-text-muted)]">
              Nenhum projeto ainda. Crie o primeiro ao lado.
            </p>
          ) : (
            <ul className="mt-6 flex flex-col gap-2">
              {projects.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-4 py-3 transition hover:border-[#c5cbd4] hover:shadow-[var(--shadow-sm)]"
                >
                  <Link to={`/editor/${p.id}`} className="min-w-0 flex-1">
                    <p className="font-medium">{p.name}</p>
                    <p className="truncate text-xs text-[var(--color-text-muted)]">
                      {[p.client, [p.city, p.state].filter(Boolean).join('/')]
                        .filter(Boolean)
                        .join(' · ') || 'Sem detalhes'}
                      {' · atualizado '}
                      {new Date(p.updatedAt).toLocaleString('pt-BR', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </p>
                  </Link>
                  <div className="hidden shrink-0 text-right sm:block">
                    <p className="text-sm font-semibold tabular-nums">
                      {formatCurrency(p.estimatedTotal ?? 0)}
                    </p>
                    <p className="text-xs tabular-nums text-[var(--color-text-muted)]">
                      {formatArea(p.builtArea ?? 0)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1 text-xs">
                    <button
                      type="button"
                      onClick={() => void handleDuplicate(p.id)}
                      className="text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:underline"
                    >
                      Duplicar
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(p)}
                      className="text-[var(--color-danger)] hover:underline"
                    >
                      Excluir
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="h-fit rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-white p-5 shadow-[var(--shadow-sm)]">
          <h2 className="font-semibold">Novo projeto</h2>
          <form className="mt-4 flex flex-col gap-3" onSubmit={(e) => void handleCreate(e)}>
            <Field
              label="Nome"
              required
              value={form.name}
              onChange={(v) => setForm({ ...form, name: v })}
            />
            <Field
              label="Cliente"
              value={form.client}
              onChange={(v) => setForm({ ...form, client: v })}
            />
            <div className="grid grid-cols-[1fr_80px] gap-2">
              <Field
                label="Cidade"
                value={form.city}
                onChange={(v) => setForm({ ...form, city: v })}
              />
              <Field
                label="UF"
                value={form.state}
                maxLength={2}
                onChange={(v) => setForm({ ...form, state: v })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">
                Observações
              </label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
              />
            </div>
            <button
              type="submit"
              disabled={creating || !form.name.trim()}
              className="mt-1 rounded-[var(--radius-md)] bg-[var(--color-accent)] py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {creating ? 'Criando…' : 'Criar e abrir'}
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  required,
  maxLength,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  required?: boolean
  maxLength?: number
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">
        {label}
      </label>
      <input
        required={required}
        value={value}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
      />
    </div>
  )
}
