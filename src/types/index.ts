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
  /** Last computed budget total (with BDI) — shown in the project list */
  estimatedTotal?: number
  notes: string
  ownerId: string
  createdAt: number
  updatedAt: number
}

export interface BudgetSettings {
  /** BDI (Benefícios e Despesas Indiretas) in percent */
  bdi: number
  /** Per-project unit price overrides, keyed by catalog code */
  priceOverrides: Record<string, number>
}

export interface ProjectDocument {
  elements: ElementRecord[]
  levels: Level[]
  budget?: BudgetSettings
  version: number
}

export interface Project {
  meta: ProjectMeta
  document: ProjectDocument
}

/** Modeling packages ("disciplinas"); the budget has its own view */
export type PackageId = 'arquitetura' | 'estrutural'
export type WorkspaceId = PackageId | 'orcamento'

export type InsumoType = 'material' | 'mao_de_obra' | 'equipamento'

/** Basic resource (material, labor hour, equipment) with a unit price */
export interface Insumo {
  code: string
  description: string
  unit: string
  type: InsumoType
  price: number
}

/** Service composition: a unit of work made of insumos × coefficients */
export interface Composicao {
  code: string
  description: string
  origin: string
  unit: string
  items: { insumo: string; coef: number }[]
}

/** A composition priced from its insumos (the unit the budget lines reference) */
export interface CostItem {
  code: string
  description: string
  origin: string
  unit: string
  unitPrice: number
  /** Catalog price before any project override */
  basePrice?: number
}

export interface QuantityLineItem {
  code: string
  description: string
  origin: string
  unit: string
  unitPrice: number
  /** Catalog price before any project override */
  basePrice?: number
  quantity: number
  subtotal: number
  category: string
  /** The line that measures the element itself (used for the area/length totals) */
  primary?: boolean
  elementId?: string
  elementType?: string
}

export interface QuantitySummary {
  floorsArea: number
  wallsArea: number
  ceilingsArea: number
  skirtingLength: number
  doorsCount: number
  windowsCount: number
  /** Sum of line items (custo direto) */
  directTotal: number
  bdiValue: number
  /** directTotal + BDI */
  estimatedTotal: number
  lineItems: QuantityLineItem[]
}

export const DEFAULT_BUDGET: BudgetSettings = { bdi: 0, priceOverrides: {} }

export const IDENTITY_TRANSFORM: Transform3D = {
  position: [0, 0, 0],
  rotation: [0, 0, 0],
  scale: [1, 1, 1],
}
