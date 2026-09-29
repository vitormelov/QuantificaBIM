import { CATEGORY_LABELS } from '@/data/costCatalog'
import type { QuantityLineItem, QuantitySummary } from '@/types'

export interface BudgetGroup {
  category: string
  label: string
  items: QuantityLineItem[]
  subtotal: number
}

/** Aggregates line items by category → catalog code, in budget order. */
export function groupBudget(lineItems: QuantityLineItem[]): BudgetGroup[] {
  const groups = new Map<string, Map<string, QuantityLineItem>>()
  for (const item of lineItems) {
    const byCode = groups.get(item.category) ?? new Map<string, QuantityLineItem>()
    const existing = byCode.get(item.code)
    if (existing) {
      existing.quantity += item.quantity
      existing.subtotal += item.subtotal
    } else {
      byCode.set(item.code, { ...item, elementId: undefined })
    }
    groups.set(item.category, byCode)
  }

  const order = Object.keys(CATEGORY_LABELS)
  return Array.from(groups.entries())
    .map(([category, byCode]) => {
      const items = Array.from(byCode.values())
        .map((i) => ({ ...i, quantity: round(i.quantity, 4), subtotal: round(i.subtotal, 2) }))
        .sort((a, b) => a.code.localeCompare(b.code))
      return {
        category,
        label: CATEGORY_LABELS[category] ?? category,
        items,
        subtotal: round(items.reduce((acc, i) => acc + i.subtotal, 0), 2),
      }
    })
    .sort((a, b) => rank(order, a.category) - rank(order, b.category))
}

function rank(order: string[], key: string) {
  const i = order.indexOf(key)
  return i === -1 ? order.length : i
}

function round(n: number, digits: number) {
  const f = 10 ** digits
  return Math.round(n * f) / f
}

/** Semicolon CSV with comma decimals and BOM — opens correctly in Excel pt-BR. */
export function budgetToCsv(
  groups: BudgetGroup[],
  summary: QuantitySummary,
  bdi: number,
): string {
  const num = (n: number, digits = 2) =>
    n.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: false })
  const cell = (s: string) => (/[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)

  const rows: string[][] = [
    ['Categoria', 'Código', 'Descrição', 'Origem', 'Unidade', 'Quantidade', 'Preço unitário (R$)', 'Subtotal (R$)'],
  ]
  for (const g of groups) {
    for (const i of g.items) {
      rows.push([g.label, i.code, i.description, i.origin, i.unit, num(i.quantity, 3), num(i.unitPrice), num(i.subtotal)])
    }
  }
  rows.push([])
  rows.push(['', '', 'Custo direto', '', '', '', '', num(summary.directTotal)])
  rows.push(['', '', `BDI (${num(bdi)}%)`, '', '', '', '', num(summary.bdiValue)])
  rows.push(['', '', 'Total', '', '', '', '', num(summary.estimatedTotal)])

  return '﻿' + rows.map((r) => r.map(cell).join(';')).join('\r\n')
}

export function downloadText(filename: string, content: string, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function slugify(s: string) {
  return (
    s
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase() || 'projeto'
  )
}
