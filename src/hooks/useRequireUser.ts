import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { authService } from '@/services/auth'
import { useEditorStore } from '@/store/editorStore'

/**
 * Waits for the auth provider to restore the session (Firebase does this asynchronously
 * after a refresh) and redirects to /login only once it reports "signed out".
 */
export function useRequireUser() {
  const user = useEditorStore((s) => s.user)
  const authReady = useEditorStore((s) => s.authReady)
  const setUser = useEditorStore((s) => s.setUser)
  const navigate = useNavigate()

  useEffect(
    () =>
      authService.subscribe((next) => {
        setUser(next)
        if (!next) navigate('/login', { replace: true })
      }),
    [setUser, navigate],
  )

  return { user, ready: authReady && user !== null }
}
