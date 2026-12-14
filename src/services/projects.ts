import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
  deleteDoc,
} from 'firebase/firestore'
import { db, isFirebaseConfigured } from '@/firebase/config'
import type { Project, ProjectDocument, ProjectMeta, ElementRecord, Level } from '@/types'
import { createId } from '@/utils/id'
import { createDefaultLevels } from '@/utils/levels'
import { migrateSiteTapume } from '@/modules/site/tapumeMigrate'

const LOCAL_KEY = 'qbim_projects'

/**
 * Firestore rejects nested arrays (our vertices are [[x, z], ...]) and undefined values,
 * so the document is stored as a JSON string. Legacy docs with a plain `document` still load.
 */
interface StoredProject {
  meta: ProjectMeta
  documentJson?: string
  document?: ProjectDocument
}

function toStored(project: Project): StoredProject {
  return {
    meta: JSON.parse(JSON.stringify(project.meta)) as ProjectMeta,
    documentJson: JSON.stringify(project.document),
  }
}

function fromStored(data: StoredProject): Project {
  const document = data.documentJson
    ? (JSON.parse(data.documentJson) as ProjectDocument)
    : (data.document ?? createEmptyDocument())
  return normalizeProject({ meta: data.meta, document })
}

function readLocal(): Project[] {
  const raw = localStorage.getItem(LOCAL_KEY)
  if (!raw) return []
  try {
    return (JSON.parse(raw) as Project[]).map(normalizeProject)
  } catch {
    return []
  }
}

function writeLocal(projects: Project[]) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(projects))
}

function normalizeElement(el: ElementRecord, levels: Level[]): ElementRecord {
  const levelId = el.placement?.levelId ?? levels[0]?.id ?? 'lvl_default'
  return {
    ...el,
    placement: {
      levelId,
      offset: el.placement?.offset ?? 0,
    },
  }
}

export function normalizeProject(project: Project): Project {
  const levels =
    project.document.levels?.length > 0
      ? project.document.levels
      : createDefaultLevels()
  return {
    ...project,
    document: {
      ...project.document,
      levels,
      elements: migrateSiteTapume(
        (project.document.elements ?? []).map((el) => normalizeElement(el as ElementRecord, levels)),
      ),
      version: project.document.version ?? 1,
    },
  }
}

export function createEmptyDocument(): ProjectDocument {
  return { elements: [], levels: createDefaultLevels(), version: 1 }
}

export function createProjectMeta(partial: {
  name: string
  client?: string
  city?: string
  state?: string
  notes?: string
  ownerId: string
}): ProjectMeta {
  const now = Date.now()
  return {
    id: createId('proj'),
    name: partial.name,
    client: partial.client ?? '',
    city: partial.city ?? '',
    state: partial.state ?? '',
    builtArea: 0,
    estimatedTotal: 0,
    notes: partial.notes ?? '',
    ownerId: partial.ownerId,
    createdAt: now,
    updatedAt: now,
  }
}

export const projectService = {
  async listByOwner(ownerId: string): Promise<ProjectMeta[]> {
    if (!isFirebaseConfigured || !db) {
      return readLocal()
        .filter((p) => p.meta.ownerId === ownerId)
        .map((p) => p.meta)
        .sort((a, b) => b.updatedAt - a.updatedAt)
    }
    const q = query(collection(db, 'projects'), where('meta.ownerId', '==', ownerId))
    const snap = await getDocs(q)
    return snap.docs
      .map((d) => (d.data() as StoredProject).meta)
      .sort((a, b) => b.updatedAt - a.updatedAt)
  },

  async get(projectId: string): Promise<Project | null> {
    if (!isFirebaseConfigured || !db) {
      return readLocal().find((p) => p.meta.id === projectId) ?? null
    }
    const ref = doc(db, 'projects', projectId)
    const snap = await getDoc(ref)
    if (!snap.exists()) return null
    return fromStored(snap.data() as StoredProject)
  },

  async create(meta: ProjectMeta, document?: ProjectDocument): Promise<Project> {
    const project = normalizeProject({
      meta,
      document: document ?? createEmptyDocument(),
    })
    if (!isFirebaseConfigured || !db) {
      const all = readLocal()
      all.push(project)
      writeLocal(all)
      return project
    }
    await setDoc(doc(db, 'projects', meta.id), toStored(project))
    return project
  },

  async save(project: Project): Promise<void> {
    const next: Project = {
      ...project,
      meta: { ...project.meta, updatedAt: Date.now() },
    }
    if (!isFirebaseConfigured || !db) {
      const all = readLocal()
      const idx = all.findIndex((p) => p.meta.id === next.meta.id)
      if (idx >= 0) all[idx] = next
      else all.push(next)
      writeLocal(all)
      return
    }
    await setDoc(doc(db, 'projects', next.meta.id), toStored(next))
  },

  async duplicate(projectId: string, ownerId: string): Promise<Project | null> {
    const source = await projectService.get(projectId)
    if (!source) return null
    const meta = createProjectMeta({
      ...source.meta,
      name: `${source.meta.name} (cópia)`,
      ownerId,
    })
    return projectService.create(
      { ...meta, builtArea: source.meta.builtArea, estimatedTotal: source.meta.estimatedTotal },
      structuredClone(source.document),
    )
  },

  async remove(projectId: string): Promise<void> {
    if (!isFirebaseConfigured || !db) {
      writeLocal(readLocal().filter((p) => p.meta.id !== projectId))
      return
    }
    await deleteDoc(doc(db, 'projects', projectId))
  },
}
