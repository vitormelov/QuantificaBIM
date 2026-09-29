import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { authService } from '@/services/auth'
import { projectService } from '@/services/projects'
import { useEditorStore } from '@/store/editorStore'

export function EditorPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const navigate = useNavigate()
  const user = useEditorStore((s) => s.user)
  const setUser = useEditorStore((s) => s.setUser)
  const loadProject = useEditorStore((s) => s.loadProject)
  const clearProject = useEditorStore((s) => s.clearProject)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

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
    if (!projectId) return
    let cancelled = false
    void (async () => {
      setLoading(true)
      setError('')
      const project = await projectService.get(projectId)
      if (cancelled) return
      if (!project) {
        setError('Projeto não encontrado')
        setLoading(false)
        return
      }
      loadProject(project)
      setLoading(false)
    })()
    return () => {
      cancelled = true
      clearProject()
    }
  }, [projectId, loadProject, clearProject])

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-[var(--color-text-muted)]">
        Abrindo projeto…
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3">
        <p className="text-sm text-[var(--color-danger)]">{error}</p>
        <button
          type="button"
          onClick={() => navigate('/projetos')}
          className="text-sm text-[var(--color-accent)] hover:underline"
        >
          Voltar aos projetos
        </button>
      </div>
    )
  }

  return <AppShell />
}
