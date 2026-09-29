import type { CostItem } from '@/types'

/** Seed fictício compatível com schema SEINFRA — trocar pelo serviço real depois */
export const COST_CATALOG: CostItem[] = [
  {
    code: '08.001.001',
    description: 'Piso cerâmico esmaltado 45x45cm inclusive argamassa e rejunte',
    origin: 'SEINFRA (fictício)',
    unit: 'm²',
    unitPrice: 68.5,
  },
  {
    code: '08.002.010',
    description: 'Contrapiso de concreto magro e = 3cm',
    origin: 'SEINFRA (fictício)',
    unit: 'm²',
    unitPrice: 28.4,
  },
  {
    code: '04.010.001',
    description: 'Alvenaria de vedação com bloco cerâmico 9x19x19cm',
    origin: 'SEINFRA (fictício)',
    unit: 'm²',
    unitPrice: 72.8,
  },
  {
    code: '04.020.001',
    description: 'Chapisco em argamassa traço 1:3',
    origin: 'SEINFRA (fictício)',
    unit: 'm²',
    unitPrice: 8.9,
  },
  {
    code: '04.020.010',
    description: 'Reboco interno em argamassa traço 1:2:8 e = 2cm',
    origin: 'SEINFRA (fictício)',
    unit: 'm²',
    unitPrice: 24.6,
  },
  {
    code: '09.001.001',
    description: 'Pintura látex PVA duas demãos sobre massa corrida',
    origin: 'SEINFRA (fictício)',
    unit: 'm²',
    unitPrice: 18.2,
  },
  {
    code: '09.002.001',
    description: 'Massa corrida PVA aplicada em paredes internas',
    origin: 'SEINFRA (fictício)',
    unit: 'm²',
    unitPrice: 12.4,
  },
  {
    code: '04.030.001',
    description: 'Argamassa de assentamento para alvenaria',
    origin: 'SEINFRA (fictício)',
    unit: 'm³',
    unitPrice: 420.0,
  },
  {
    code: '08.010.001',
    description: 'Forro de gesso acartonado liso incluindo estrutura',
    origin: 'SEINFRA (fictício)',
    unit: 'm²',
    unitPrice: 55.0,
  },
  {
    code: '08.020.001',
    description: 'Rodapé cerâmico h=7cm inclusive assentamento',
    origin: 'SEINFRA (fictício)',
    unit: 'm',
    unitPrice: 18.5,
  },
  {
    code: '07.001.001',
    description: 'Porta de madeira interna 0,80x2,10m completa',
    origin: 'SEINFRA (fictício)',
    unit: 'un',
    unitPrice: 850.0,
  },
  {
    code: '07.010.001',
    description: 'Janela de alumínio maxim-ar 1,20x1,00m',
    origin: 'SEINFRA (fictício)',
    unit: 'un',
    unitPrice: 680.0,
  },
]
