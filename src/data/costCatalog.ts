import type { Composicao, Insumo, InsumoType, PackageId } from '@/types'

const ORIGIN = 'SEINFRA (fictício)'

/** Seed fictício de insumos — trocar pela base real (SEINFRA/SINAPI) depois */
export const INSUMOS: Insumo[] = [
  // Mão de obra (com encargos)
  { code: 'MO.001', description: 'Pedreiro', unit: 'h', type: 'mao_de_obra', price: 28.5 },
  { code: 'MO.002', description: 'Servente', unit: 'h', type: 'mao_de_obra', price: 20.1 },
  { code: 'MO.003', description: 'Carpinteiro de formas', unit: 'h', type: 'mao_de_obra', price: 28.5 },
  { code: 'MO.004', description: 'Armador', unit: 'h', type: 'mao_de_obra', price: 28.5 },
  { code: 'MO.005', description: 'Pintor', unit: 'h', type: 'mao_de_obra', price: 28.0 },
  { code: 'MO.006', description: 'Gesseiro', unit: 'h', type: 'mao_de_obra', price: 27.0 },
  { code: 'MO.007', description: 'Ladrilhista', unit: 'h', type: 'mao_de_obra', price: 28.5 },
  { code: 'MO.008', description: 'Montador de esquadrias', unit: 'h', type: 'mao_de_obra', price: 29.0 },

  // Materiais — argamassas e concreto
  { code: 'MA.001', description: 'Cimento Portland CP II-32', unit: 'kg', type: 'material', price: 0.85 },
  { code: 'MA.002', description: 'Areia média lavada', unit: 'm³', type: 'material', price: 120.0 },
  { code: 'MA.003', description: 'Brita 1', unit: 'm³', type: 'material', price: 130.0 },
  { code: 'MA.004', description: 'Cal hidratada CH-III', unit: 'kg', type: 'material', price: 1.1 },
  { code: 'MA.005', description: 'Concreto usinado bombeável fck 25 MPa', unit: 'm³', type: 'material', price: 520.0 },
  // Alvenaria
  { code: 'MA.010', description: 'Bloco cerâmico de vedação 9x19x19cm', unit: 'un', type: 'material', price: 1.35 },
  { code: 'MA.011', description: 'Bloco de concreto 14x19x39cm', unit: 'un', type: 'material', price: 3.6 },
  { code: 'MA.012', description: 'Tijolo maciço comum 5x10x20cm', unit: 'un', type: 'material', price: 0.95 },
  // Revestimentos e pisos
  { code: 'MA.020', description: 'Argamassa colante AC-II', unit: 'kg', type: 'material', price: 0.9 },
  { code: 'MA.021', description: 'Rejunte cimentício', unit: 'kg', type: 'material', price: 3.5 },
  { code: 'MA.022', description: 'Placa cerâmica esmaltada 45x45cm', unit: 'm²', type: 'material', price: 38.0 },
  { code: 'MA.023', description: 'Porcelanato polido 60x60cm', unit: 'm²', type: 'material', price: 85.0 },
  { code: 'MA.024', description: 'Rodapé cerâmico h=7cm', unit: 'm', type: 'material', price: 9.0 },
  { code: 'MA.025', description: 'Rodapé porcelanato h=10cm', unit: 'm', type: 'material', price: 20.0 },
  { code: 'MA.026', description: 'Junta plástica 3mm', unit: 'm', type: 'material', price: 1.8 },
  { code: 'MA.027', description: 'Gesso em pó para revestimento', unit: 'kg', type: 'material', price: 1.1 },
  // Pintura
  { code: 'MA.030', description: 'Massa corrida PVA', unit: 'kg', type: 'material', price: 2.8 },
  { code: 'MA.031', description: 'Tinta látex PVA', unit: 'l', type: 'material', price: 14.0 },
  { code: 'MA.032', description: 'Selador acrílico', unit: 'l', type: 'material', price: 11.0 },
  { code: 'MA.033', description: 'Hidrofugante à base de silicone', unit: 'l', type: 'material', price: 22.0 },
  // Forros
  { code: 'MA.040', description: 'Chapa de gesso acartonado ST 12,5mm', unit: 'm²', type: 'material', price: 24.0 },
  { code: 'MA.041', description: 'Perfil metálico para forro', unit: 'm', type: 'material', price: 6.5 },
  { code: 'MA.042', description: 'Régua de PVC 200mm', unit: 'm²', type: 'material', price: 28.0 },
  // Esquadrias
  { code: 'MA.050', description: 'Porta de madeira 80x210cm com batente e ferragens', unit: 'un', type: 'material', price: 620.0 },
  { code: 'MA.051', description: 'Porta de alumínio de abrir com veneziana', unit: 'm²', type: 'material', price: 620.0 },
  { code: 'MA.052', description: 'Janela de alumínio de correr com vidro', unit: 'm²', type: 'material', price: 430.0 },
  { code: 'MA.053', description: 'Janela de alumínio maxim-ar com vidro', unit: 'm²', type: 'material', price: 470.0 },
  // Estrutura
  { code: 'MA.060', description: 'Aço CA-50 (vergalhão)', unit: 'kg', type: 'material', price: 7.8 },
  { code: 'MA.061', description: 'Arame recozido nº 18', unit: 'kg', type: 'material', price: 12.0 },
  { code: 'MA.062', description: 'Chapa compensada resinada 17mm', unit: 'm²', type: 'material', price: 42.0 },
  { code: 'MA.063', description: 'Sarrafo/pontalete de madeira', unit: 'm', type: 'material', price: 4.5 },
  { code: 'MA.064', description: 'Prego de aço com cabeça', unit: 'kg', type: 'material', price: 14.0 },
  { code: 'MA.065', description: 'Desmoldante para formas', unit: 'l', type: 'material', price: 9.0 },
  { code: 'MA.066', description: 'Vigota treliçada TR8', unit: 'm', type: 'material', price: 9.5 },
  { code: 'MA.067', description: 'Lajota cerâmica para laje', unit: 'un', type: 'material', price: 2.8 },

  // Equipamentos
  { code: 'EQ.001', description: 'Betoneira 400 l', unit: 'h', type: 'equipamento', price: 3.5 },
  { code: 'EQ.002', description: 'Vibrador de imersão', unit: 'h', type: 'equipamento', price: 2.8 },
  { code: 'EQ.003', description: 'Escora metálica (locação)', unit: 'm²·mês', type: 'equipamento', price: 6.0 },
]

const c = (insumo: string, coef: number) => ({ insumo, coef })

/** Composições de serviço: preço unitário = Σ coeficiente × preço do insumo */
export const COMPOSICOES: Composicao[] = [
  // ——— Arquitetura ———
  {
    code: '08.001.001',
    description: 'Piso cerâmico esmaltado 45x45cm inclusive argamassa e rejunte',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.022', 1.05), c('MA.020', 5), c('MA.021', 0.3), c('MO.007', 0.45), c('MO.002', 0.25)],
  },
  {
    code: '08.001.010',
    description: 'Piso porcelanato polido 60x60cm inclusive argamassa e rejunte',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.023', 1.05), c('MA.020', 6), c('MA.021', 0.3), c('MO.007', 0.6), c('MO.002', 0.3)],
  },
  {
    code: '08.001.020',
    description: 'Piso em cimento queimado e = 3cm com junta plástica',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.001', 12), c('MA.002', 0.035), c('MA.026', 1.2), c('MO.001', 0.8), c('MO.002', 0.6)],
  },
  {
    code: '08.002.010',
    description: 'Contrapiso em argamassa traço 1:4 e = 3cm',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.001', 10), c('MA.002', 0.036), c('MO.001', 0.35), c('MO.002', 0.35), c('EQ.001', 0.05)],
  },
  {
    code: '08.020.001',
    description: 'Rodapé cerâmico h=7cm inclusive assentamento',
    origin: ORIGIN,
    unit: 'm',
    items: [c('MA.024', 1.05), c('MA.020', 0.5), c('MO.007', 0.15), c('MO.002', 0.08)],
  },
  {
    code: '08.020.010',
    description: 'Rodapé porcelanato h=10cm inclusive assentamento',
    origin: ORIGIN,
    unit: 'm',
    items: [c('MA.025', 1.05), c('MA.020', 0.6), c('MO.007', 0.2), c('MO.002', 0.1)],
  },
  {
    code: '08.020.020',
    description: 'Rodapé cimentado h=7cm',
    origin: ORIGIN,
    unit: 'm',
    items: [c('MA.001', 1.5), c('MA.002', 0.004), c('MO.001', 0.25), c('MO.002', 0.15)],
  },
  {
    code: '04.010.001',
    description: 'Alvenaria de vedação com bloco cerâmico 9x19x19cm, inclusive argamassa',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.010', 25), c('MA.001', 3.2), c('MA.004', 1.6), c('MA.002', 0.012), c('MO.001', 0.8), c('MO.002', 0.45)],
  },
  {
    code: '04.010.010',
    description: 'Alvenaria de vedação com bloco de concreto 14x19x39cm, inclusive argamassa',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.011', 12.8), c('MA.001', 4), c('MA.004', 2), c('MA.002', 0.014), c('MO.001', 0.7), c('MO.002', 0.4)],
  },
  {
    code: '04.010.020',
    description: 'Alvenaria de tijolo maciço comum e = 10cm, inclusive argamassa',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.012', 60), c('MA.001', 5.5), c('MA.004', 2.8), c('MA.002', 0.022), c('MO.001', 1.2), c('MO.002', 0.7)],
  },
  {
    code: '04.020.001',
    description: 'Chapisco em argamassa traço 1:3',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.001', 2.4), c('MA.002', 0.005), c('MO.001', 0.1), c('MO.002', 0.1)],
  },
  {
    code: '04.020.010',
    description: 'Reboco em argamassa traço 1:2:8 e = 2cm',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.001', 3.8), c('MA.004', 3), c('MA.002', 0.024), c('MO.001', 0.45), c('MO.002', 0.3)],
  },
  {
    code: '04.020.020',
    description: 'Revestimento em gesso liso desempenado sobre alvenaria',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.027', 12), c('MO.006', 0.5), c('MO.002', 0.15)],
  },
  {
    code: '09.002.001',
    description: 'Massa corrida PVA com selador, duas demãos',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.030', 1.2), c('MA.032', 0.1), c('MO.005', 0.25), c('MO.002', 0.05)],
  },
  {
    code: '09.001.001',
    description: 'Pintura látex PVA duas demãos em paredes',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.031', 0.3), c('MO.005', 0.4), c('MO.002', 0.05)],
  },
  {
    code: '09.001.010',
    description: 'Pintura látex PVA duas demãos em forro',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.031', 0.28), c('MO.005', 0.42), c('MO.002', 0.05)],
  },
  {
    code: '09.003.001',
    description: 'Limpeza e aplicação de hidrofugante em alvenaria aparente',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.033', 0.25), c('MO.005', 0.2), c('MO.002', 0.1)],
  },
  {
    code: '08.010.001',
    description: 'Forro de gesso acartonado liso incluindo estrutura',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.040', 1.05), c('MA.041', 3.2), c('MO.006', 0.35), c('MO.002', 0.1)],
  },
  {
    code: '08.010.010',
    description: 'Forro de PVC em réguas 200mm incluindo estrutura',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.042', 1.05), c('MA.041', 2), c('MO.006', 0.25), c('MO.002', 0.1)],
  },
  {
    code: '07.001.001',
    description: 'Porta de madeira interna 0,80x2,10m completa, instalada',
    origin: ORIGIN,
    unit: 'un',
    items: [c('MA.050', 1), c('MO.003', 3), c('MO.002', 1)],
  },
  {
    code: '07.001.010',
    description: 'Porta de alumínio de abrir com veneziana, instalada',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.051', 1), c('MO.008', 1.5), c('MO.002', 0.5)],
  },
  {
    code: '07.010.001',
    description: 'Janela de alumínio de correr com vidro, instalada',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.052', 1), c('MO.008', 1.2), c('MO.002', 0.4)],
  },
  {
    code: '07.010.010',
    description: 'Janela de alumínio maxim-ar com vidro, instalada',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.053', 1), c('MO.008', 1.3), c('MO.002', 0.4)],
  },

  // ——— Estrutural ———
  {
    code: '03.001.001',
    description: 'Escavação manual de cava para fundação',
    origin: ORIGIN,
    unit: 'm³',
    items: [c('MO.002', 3.5)],
  },
  {
    code: '03.001.010',
    description: 'Reaterro manual compactado em camadas',
    origin: ORIGIN,
    unit: 'm³',
    items: [c('MO.002', 1.8)],
  },
  {
    code: '03.002.001',
    description: 'Lastro de concreto magro e = 5cm',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.001', 11), c('MA.002', 0.03), c('MA.003', 0.03), c('MO.001', 0.15), c('MO.002', 0.3), c('EQ.001', 0.05)],
  },
  {
    code: '05.001.001',
    description: 'Concreto usinado fck 25 MPa, lançamento e adensamento',
    origin: ORIGIN,
    unit: 'm³',
    items: [c('MA.005', 1.05), c('MO.001', 1.2), c('MO.002', 2.4), c('EQ.002', 0.5)],
  },
  {
    code: '05.002.001',
    description: 'Forma de madeira para fundações, 2 reaproveitamentos',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.062', 0.3), c('MA.063', 2), c('MA.064', 0.25), c('MA.065', 0.02), c('MO.003', 1.1), c('MO.002', 0.3)],
  },
  {
    code: '05.002.010',
    description: 'Forma de compensado para pilares e vigas, 3 reaproveitamentos',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.062', 0.4), c('MA.063', 2.5), c('MA.064', 0.2), c('MA.065', 0.03), c('MO.003', 1.3), c('MO.002', 0.35)],
  },
  {
    code: '05.002.020',
    description: 'Forma de compensado para laje maciça, 3 reaproveitamentos',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.062', 0.35), c('MA.063', 1.5), c('MA.064', 0.15), c('MA.065', 0.03), c('MO.003', 0.9), c('MO.002', 0.3)],
  },
  {
    code: '05.003.001',
    description: 'Armação em aço CA-50, corte, dobra e montagem',
    origin: ORIGIN,
    unit: 'kg',
    items: [c('MA.060', 1.1), c('MA.061', 0.025), c('MO.004', 0.08), c('MO.002', 0.04)],
  },
  {
    code: '05.004.001',
    description: 'Escoramento metálico de laje, montagem e desmontagem',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('EQ.003', 1), c('MO.003', 0.2), c('MO.002', 0.2)],
  },
  {
    code: '05.005.001',
    description: 'Laje pré-moldada treliçada h=12cm (vigotas + lajotas), exceto capa',
    origin: ORIGIN,
    unit: 'm²',
    items: [c('MA.066', 2.4), c('MA.067', 7), c('MO.001', 0.35), c('MO.002', 0.5)],
  },
]

export const PACKAGE_LABELS: Record<PackageId, string> = {
  arquitetura: 'Arquitetura',
  estrutural: 'Estrutural',
}

/** Budget categories: label, package and display order */
export const CATEGORIES: { id: string; label: string; pkg: PackageId }[] = [
  { id: 'fundação', label: 'Fundações', pkg: 'estrutural' },
  { id: 'pilar', label: 'Pilares', pkg: 'estrutural' },
  { id: 'viga', label: 'Vigas', pkg: 'estrutural' },
  { id: 'laje', label: 'Lajes', pkg: 'estrutural' },
  { id: 'piso', label: 'Pisos', pkg: 'arquitetura' },
  { id: 'rodapé', label: 'Rodapés', pkg: 'arquitetura' },
  { id: 'parede', label: 'Paredes', pkg: 'arquitetura' },
  { id: 'forro', label: 'Forros', pkg: 'arquitetura' },
  { id: 'porta', label: 'Portas', pkg: 'arquitetura' },
  { id: 'janela', label: 'Janelas', pkg: 'arquitetura' },
]

export const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c.label]),
)

export const INSUMO_TYPE_LABELS: Record<InsumoType, string> = {
  material: 'Material',
  mao_de_obra: 'Mão de obra',
  equipamento: 'Equipamento',
}
