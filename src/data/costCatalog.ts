import type { CostItem } from '@/types'

const ORIGIN = 'SEINFRA (fictício)'

/** Seed fictício compatível com schema SEINFRA — trocar pelo serviço real depois */
export const COST_CATALOG: CostItem[] = [
  // Pisos
  {
    code: '08.001.001',
    description: 'Piso cerâmico esmaltado 45x45cm inclusive argamassa e rejunte',
    origin: ORIGIN,
    unit: 'm²',
    unitPrice: 68.5,
  },
  {
    code: '08.001.010',
    description: 'Piso porcelanato polido 60x60cm inclusive argamassa e rejunte',
    origin: ORIGIN,
    unit: 'm²',
    unitPrice: 129.9,
  },
  {
    code: '08.001.020',
    description: 'Piso em cimento queimado e = 3cm com junta plástica',
    origin: ORIGIN,
    unit: 'm²',
    unitPrice: 58.0,
  },
  {
    code: '08.002.010',
    description: 'Contrapiso de concreto magro e = 3cm',
    origin: ORIGIN,
    unit: 'm²',
    unitPrice: 28.4,
  },
  // Rodapés
  {
    code: '08.020.001',
    description: 'Rodapé cerâmico h=7cm inclusive assentamento',
    origin: ORIGIN,
    unit: 'm',
    unitPrice: 18.5,
  },
  {
    code: '08.020.010',
    description: 'Rodapé porcelanato h=10cm inclusive assentamento',
    origin: ORIGIN,
    unit: 'm',
    unitPrice: 32.0,
  },
  {
    code: '08.020.020',
    description: 'Rodapé cimentado h=7cm',
    origin: ORIGIN,
    unit: 'm',
    unitPrice: 14.8,
  },
  // Alvenaria
  {
    code: '04.010.001',
    description: 'Alvenaria de vedação com bloco cerâmico 9x19x19cm',
    origin: ORIGIN,
    unit: 'm²',
    unitPrice: 72.8,
  },
  {
    code: '04.010.010',
    description: 'Alvenaria de vedação com bloco de concreto 14x19x39cm',
    origin: ORIGIN,
    unit: 'm²',
    unitPrice: 84.3,
  },
  {
    code: '04.010.020',
    description: 'Alvenaria de tijolo maciço comum e = 10cm',
    origin: ORIGIN,
    unit: 'm²',
    unitPrice: 118.6,
  },
  {
    code: '04.030.001',
    description: 'Argamassa de assentamento para alvenaria',
    origin: ORIGIN,
    unit: 'm³',
    unitPrice: 420.0,
  },
  // Revestimentos
  {
    code: '04.020.001',
    description: 'Chapisco em argamassa traço 1:3',
    origin: ORIGIN,
    unit: 'm²',
    unitPrice: 8.9,
  },
  {
    code: '04.020.010',
    description: 'Reboco interno em argamassa traço 1:2:8 e = 2cm',
    origin: ORIGIN,
    unit: 'm²',
    unitPrice: 24.6,
  },
  {
    code: '04.020.020',
    description: 'Revestimento em gesso liso desempenado aplicado sobre alvenaria',
    origin: ORIGIN,
    unit: 'm²',
    unitPrice: 32.5,
  },
  // Pintura
  {
    code: '09.002.001',
    description: 'Massa corrida PVA aplicada em paredes internas',
    origin: ORIGIN,
    unit: 'm²',
    unitPrice: 12.4,
  },
  {
    code: '09.001.001',
    description: 'Pintura látex PVA duas demãos sobre massa corrida',
    origin: ORIGIN,
    unit: 'm²',
    unitPrice: 18.2,
  },
  {
    code: '09.001.010',
    description: 'Pintura látex PVA duas demãos em forro',
    origin: ORIGIN,
    unit: 'm²',
    unitPrice: 16.5,
  },
  {
    code: '09.003.001',
    description: 'Limpeza e aplicação de hidrofugante em alvenaria aparente',
    origin: ORIGIN,
    unit: 'm²',
    unitPrice: 14.2,
  },
  // Forros
  {
    code: '08.010.001',
    description: 'Forro de gesso acartonado liso incluindo estrutura',
    origin: ORIGIN,
    unit: 'm²',
    unitPrice: 55.0,
  },
  {
    code: '08.010.010',
    description: 'Forro de PVC em réguas 200mm incluindo estrutura',
    origin: ORIGIN,
    unit: 'm²',
    unitPrice: 48.0,
  },
  // Esquadrias
  {
    code: '07.001.001',
    description: 'Porta de madeira interna 0,80x2,10m completa',
    origin: ORIGIN,
    unit: 'un',
    unitPrice: 850.0,
  },
  {
    code: '07.001.010',
    description: 'Porta de alumínio de abrir com veneziana, inclusive instalação',
    origin: ORIGIN,
    unit: 'm²',
    unitPrice: 780.0,
  },
  {
    code: '07.010.001',
    description: 'Janela de alumínio de correr com vidro, inclusive instalação',
    origin: ORIGIN,
    unit: 'm²',
    unitPrice: 566.0,
  },
  {
    code: '07.010.010',
    description: 'Janela de alumínio maxim-ar com vidro, inclusive instalação',
    origin: ORIGIN,
    unit: 'm²',
    unitPrice: 610.0,
  },
]

/** Human labels for quantity categories, in budget order */
export const CATEGORY_LABELS: Record<string, string> = {
  piso: 'Pisos',
  rodapé: 'Rodapés',
  parede: 'Paredes',
  forro: 'Forros',
  porta: 'Portas',
  janela: 'Janelas',
}
