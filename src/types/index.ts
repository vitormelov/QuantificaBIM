export type Vec3 = [number, number, number]
export type Vec2 = [number, number]

export interface Transform3D {
  position: Vec3
  rotation: Vec3
  scale: Vec3
}

export interface ElementRelations {
  parentId?: string
  hostId?: string
  roomId?: string
}

export interface ElementMeta {
  createdAt: number
  updatedAt: number
}

/** Revit-style placement: level + offset from that plane */
export interface ElementPlacement {
  levelId: string
  /** Vertical offset from the level plane (meters) */
  offset: number
}

export interface Level {
  id: string
  name: string
  /** Absolute Y elevation from project origin */
  elevation: number
  /** Story height used to place the next level above */
  height: number
  index: number
}

export interface ElementRecord {
  id: string
  type: string
  name: string
  transform: Transform3D
  props: Record<string, unknown>
  relations: ElementRelations
  placement: ElementPlacement
  meta: ElementMeta
}

export interface ProjectMeta {
  id: string
  name: string
  client: string
  city: string
  state: string
  builtArea: number
  notes: string
  ownerId: string
  createdAt: number
  updatedAt: number
}

export interface ProjectDocument {
  elements: ElementRecord[]
  levels: Level[]
  version: number
}

export interface Project {
  meta: ProjectMeta
  document: ProjectDocument
}

export interface CostItem {
  code: string
  description: string
  origin: string
  unit: string
  unitPrice: number
}

export interface QuantityLineItem {
  code: string
  description: string
  origin: string
  unit: string
  unitPrice: number
  quantity: number
  subtotal: number
  category: string
  elementId?: string
  elementType?: string
}

export interface QuantitySummary {
  floorsArea: number
  wallsArea: number
  ceilingsArea: number
  skirtingLength: number
  estimatedTotal: number
  lineItems: QuantityLineItem[]
}

export const IDENTITY_TRANSFORM: Transform3D = {
  position: [0, 0, 0],
  rotation: [0, 0, 0],
  scale: [1, 1, 1],
}
