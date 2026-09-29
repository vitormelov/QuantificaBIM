import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { LoginPage } from '@/pages/LoginPage'
import { ProjectsPage } from '@/pages/ProjectsPage'

// The editor pulls in three.js — load it only when a project is opened.
const EditorPage = lazy(() => import('@/pages/EditorPage'))

function Loading() {
  return (
    <div className="flex h-full items-center justify-center text-sm text-[var(--color-text-muted)]">
      Carregando editor…
    </div>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Navigate to="/projetos" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/projetos" element={<ProjectsPage />} />
          <Route path="/editor/:projectId" element={<EditorPage />} />
          <Route path="*" element={<Navigate to="/projetos" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
