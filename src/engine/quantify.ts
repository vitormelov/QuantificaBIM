import { registry } from '@/engine/registry'
import type { CostItem, ElementRecord, QuantityLineItem, QuantitySummary } from '@/types'

export function getRelated(elements: ElementRecord[], elementId: string): ElementRecord[] {
  return elements.filter(
    (el) => el.relations.parentId === elementId || el.relations.roomId === elementId,
  )
}

export function getByHost(elements: ElementRecord[], hostId: string): ElementRecord[] {
  return elements.filter((el) => el.relations.hostId === hostId)
}

export function quantifyAll(
  elements: ElementRecord[],
  catalog: CostItem[],
  bdiPercent = 0,
): QuantitySummary {
  const lineItems: QuantityLineItem[] = []
  const ctx = {
    elements,
    catalog,
    getRelated: (id: string) => getRelated(elements, id),
    getByHost: (id: string) => getByHost(elements, id),
  }

  for (const element of elements) {
    const mod = registry.get(element.type)
    if (!mod) continue
    try {
      const items = mod.quantify(element, ctx)
      lineItems.push(...items)
    } catch (err) {
      console.warn(`[quantify] Failed for ${element.id}`, err)
    }
  }

  const floorsArea = sumCategory(lineItems, 'piso', 'm²')
  const wallsArea = sumCategory(lineItems, 'parede', 'm²')
  const ceilingsArea = sumCategory(lineItems, 'forro', 'm²')
  const skirtingLength = sumCategory(lineItems, 'rodapé', 'm')
  const directTotal = round2(lineItems.reduce((acc, item) => acc + item.subtotal, 0))
  const bdiValue = round2(directTotal * (Math.max(0, bdiPercent) / 100))
  const doorsCount = elements.filter((e) => e.type === 'door').length
  const windowsCount = elements.filter((e) => e.type === 'window').length

  return {
    floorsArea,
    wallsArea,
    ceilingsArea,
    skirtingLength,
    doorsCount,
    windowsCount,
    directTotal,
    bdiValue,
    estimatedTotal: round2(directTotal + bdiValue),
    lineItems,
  }
}

/** Only primary lines count, so finishes applied over the same area aren't summed twice. */
function sumCategory(items: QuantityLineItem[], category: string, unit: string): number {
  return items
    .filter((i) => i.primary && i.category === category && i.unit === unit)
    .reduce((acc, i) => acc + i.quantity, 0)
}

export function findCatalogItem(catalog: CostItem[], code: string): CostItem | undefined {
  return catalog.find((c) => c.code === code)
}

/** Drops null lines (missing catalog code or zero quantity). */
/** Marks the line that measures the element (e.g. masonry net area, floor finish area). */
export function primaryLine(item: QuantityLineItem | null): QuantityLineItem | null {
  return item ? { ...item, primary: true } : null
}

export function compactLines(items: (QuantityLineItem | null)[]): QuantityLineItem[] {
  return items.filter((i): i is QuantityLineItem => i !== null)
}

export function lineFromCatalog(
  catalog: CostItem[],
  code: string,
  quantity: number,
  category: string,
  elementId?: string,
  elementType?: string,
): QuantityLineItem | null {
  const item = findCatalogItem(catalog, code)
  if (!item || quantity <= 0) return null
  return {
    code: item.code,
    description: item.description,
    origin: item.origin,
    unit: item.unit,
    unitPrice: item.unitPrice,
    basePrice: item.basePrice ?? item.unitPrice,
    quantity: round4(quantity),
    subtotal: round2(quantity * item.unitPrice),
    category,
    elementId,
    elementType,
  }
}

function round2(n: number) {
  return Math.round(n * 100) / 100
}

function round4(n: number) {
  return Math.round(n * 10000) / 10000
}
