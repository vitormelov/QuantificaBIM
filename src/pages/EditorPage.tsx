import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { persistenceBridge } from '@/engine/persistence'
import { useRequireUser } from '@/hooks/useRequireUser'
import { projectService } from '@/services/projects'
import { useEditorStore } from '@/store/editorStore'
import { registerAllModules } from '@/modules'

registerAllModules()

export default function EditorPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const navigate = useNavigate()
  const { ready } = useRequireUser()
  const loadProject = useEditorStore((s) => s.loadProject)
  const clearProject = useEditorStore((s) => s.clearProject)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!projectId || !ready) return
    let cancelled = false
    void (async () => {
      setLoading(true)
      setError('')
      try {
        const project = await projectService.get(projectId)
        if (cancelled) return
        if (!project) {
          setError('Projeto não encontrado')
        } else {
          loadProject(project)
        }
      } catch (err) {
        console.error('[editor] load failed', err)
        if (!cancelled) setError('Não foi possível abrir o projeto')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
      clearProject()
    }
  }, [projectId, ready, loadProject, clearProject])

  // Save pending changes if the tab is closed or reloaded mid-debounce.
  useEffect(() => {
    const onUnload = () => void persistenceBridge.flush()
    window.addEventListener('beforeunload', onUnload)
    return () => window.removeEventListener('beforeunload', onUnload)
  }, [])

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
