import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authService } from '@/services/auth'
import { createProjectMeta, projectService } from '@/services/projects'
import type { ProjectMeta } from '@/types'
import { useEditorStore } from '@/store/editorStore'

export function ProjectsPage() {
  const navigate = useNavigate()
  const user = useEditorStore((s) => s.user)
  const setUser = useEditorStore((s) => s.setUser)
  const [projects, setProjects] = useState<ProjectMeta[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({
    name: '',
    client: '',
    city: '',
    state: '',
    notes: '',
  })

  useEffect(() => {
    if (!user) {
      const local = authService.getLocalUser()
      if (local) setUser(local)
      else {
        navigate('/login')
        return
      }
    }
  }, [user, setUser, navigate])

  useEffect(() => {
    const ownerId = user?.uid ?? authService.getLocalUser()?.uid
    if (!ownerId) return
    void (async () => {
      setLoading(true)
      const list = await projectService.listByOwner(ownerId)
      setProjects(list)
      setLoading(false)
    })()
  }, [user])

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    const ownerId = user?.uid ?? authService.getLocalUser()?.uid
    if (!ownerId || !form.name.trim()) return
    setCreating(true)
    const meta = createProjectMeta({
      name: form.name.trim(),
      client: form.client,
      city: form.city,
      state: form.state,
      notes: form.notes,
      ownerId,
    })
    const project = await projectService.create(meta)
    setCreating(false)
    navigate(`/editor/${project.meta.id}`)
  }

  async function handleDelete(id: string) {
    if (!confirm('Excluir este projeto?')) return
    await projectService.remove(id)
    setProjects((prev) => prev.filter((p) => p.id !== id))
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
            <span>{user?.email}</span>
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
                  className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-4 py-3 transition hover:border-[#c5cbd4]"
                >
                  <Link to={`/editor/${p.id}`} className="min-w-0 flex-1">
                    <p className="font-medium">{p.name}</p>
                    <p className="truncate text-xs text-[var(--color-text-muted)]">
                      {[p.client, p.city, p.state].filter(Boolean).join(' · ') || 'Sem detalhes'}
                      {' · '}
                      {new Date(p.updatedAt).toLocaleString('pt-BR')}
                    </p>
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleDelete(p.id)}
                    className="ml-3 text-xs text-[var(--color-danger)] hover:underline"
                  >
                    Excluir
                  </button>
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
            <div className="grid grid-cols-2 gap-2">
              <Field
                label="Cidade"
                value={form.city}
                onChange={(v) => setForm({ ...form, city: v })}
              />
              <Field
                label="Estado"
                value={form.state}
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
}: {
  label: string
  value: string
  onChange: (v: string) => void
  required?: boolean
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">
        {label}
      </label>
      <input
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
      />
    </div>
  )
}
