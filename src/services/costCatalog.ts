import { COST_CATALOG } from '@/data/costCatalog'
import type { BudgetSettings, CostItem } from '@/types'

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

  /** Catalog with the project's price overrides applied (basePrice keeps the original). */
  withOverrides(budget?: BudgetSettings): CostItem[] {
    const overrides = budget?.priceOverrides ?? {}
    return COST_CATALOG.map((item) => {
      const override = overrides[item.code]
      return override != null && Number.isFinite(override)
        ? { ...item, unitPrice: override, basePrice: item.unitPrice }
        : { ...item, basePrice: item.unitPrice }
    })
  },
}
