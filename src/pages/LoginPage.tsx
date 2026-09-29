import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authService } from '@/services/auth'
import { isFirebaseConfigured } from '@/firebase/config'
import { useEditorStore } from '@/store/editorStore'

export function LoginPage() {
  const navigate = useNavigate()
  const setUser = useEditorStore((s) => s.setUser)
  const [email, setEmail] = useState('dev@quantifica.local')
  const [password, setPassword] = useState('quantifica123')
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!isFirebaseConfigured) {
      const user = authService.getLocalUser()
      if (user) {
        setUser(user)
      }
    }
  }, [setUser])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const user =
        mode === 'in'
          ? await authService.signIn(email, password)
          : await authService.signUp(email, password)
      setUser(user)
      navigate('/projetos')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na autenticação')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-full items-center justify-center overflow-hidden px-4">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 20% 20%, #dbeafe 0%, transparent 55%), radial-gradient(ellipse 70% 50% at 80% 80%, #f1f5f9 0%, transparent 50%), linear-gradient(180deg, #f8fafc 0%, #ffffff 100%)',
        }}
      />
      <div className="relative w-full max-w-md rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-white/90 p-8 shadow-[var(--shadow-md)] backdrop-blur">
        <p className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight">
          QuantificaBIM
        </p>
        <p className="mt-2 text-sm text-[var(--color-text-muted)]">
          Desenhe a construção. Obtenha quantitativos e orçamento automaticamente.
        </p>

        {!isFirebaseConfigured && (
          <div className="mt-4 rounded-[var(--radius-sm)] bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Firebase não configurado — modo local (localStorage). Qualquer e-mail funciona.
          </div>
        )}

        <form className="mt-6 flex flex-col gap-3" onSubmit={onSubmit}>
          <input
            type="email"
            required
            placeholder="E-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2.5 text-sm outline-none focus:border-[var(--color-accent)]"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2.5 text-sm outline-none focus:border-[var(--color-accent)]"
          />
          {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="mt-1 rounded-[var(--radius-md)] bg-[var(--color-accent)] py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {loading ? 'Aguarde…' : mode === 'in' ? 'Entrar' : 'Criar conta'}
          </button>
        </form>

        <button
          type="button"
          className="mt-4 text-sm text-[var(--color-text-muted)] underline-offset-2 hover:underline"
          onClick={() => setMode(mode === 'in' ? 'up' : 'in')}
        >
          {mode === 'in' ? 'Criar uma conta' : 'Já tenho conta'}
        </button>

        <p className="mt-6 text-center text-xs text-[var(--color-text-muted)]">
          <Link to="/projetos" className="hover:text-[var(--color-text)]">
            Continuar
          </Link>
        </p>
      </div>
    </div>
  )
}
