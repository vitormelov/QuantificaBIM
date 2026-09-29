import { COST_CATALOG } from '@/data/costCatalog'
import type { CostItem } from '@/types'

/** Serviço de catálogo — hoje seed local; depois conecta à SEINFRA */
export const costCatalogService = {
  async getAll(): Promise<CostItem[]> {
    return COST_CATALOG
  },

  getSync(): CostItem[] {
    return COST_CATALOG
  },

  findByCode(code: string): CostItem | undefined {
    return COST_CATALOG.find((c) => c.code === code)
  },
}
