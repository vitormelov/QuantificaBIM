import type { ModelWorkspaceId } from '@/types'

export interface ToolEntry {
  id: string
  label: string
  icon: string
}

/** Toolbar per package; the number key shortcut is the 1-based position. */
export const TOOLS_BY_PACKAGE: Record<ModelWorkspaceId, ToolEntry[]> = {
  // Everything together: editing tools only (drawing stays in each discipline).
  completo: [
    { id: 'select', label: 'Selecionar', icon: 'select' },
    { id: 'measure', label: 'Medir', icon: 'measure' },
    { id: 'delete', label: 'Apagar', icon: 'delete' },
    { id: 'align', label: 'Alinhar', icon: 'align' },
    { id: 'copy', label: 'Copiar', icon: 'copy' },
    { id: 'move', label: 'Mover', icon: 'move' },
  ],
  terreno: [
    { id: 'select', label: 'Selecionar', icon: 'select' },
    { id: 'site.rect', label: 'Terreno', icon: 'site' },
    { id: 'site.draw', label: 'Irregular', icon: 'site-poly' },
    { id: 'tapume.portao', label: 'Portão', icon: 'tapume-portao' },
    { id: 'tapume.porta', label: 'Porta', icon: 'tapume-porta' },
    { id: 'facility.refeitorio', label: 'Refeitório', icon: 'facility-refeitorio' },
    { id: 'facility.banheiro', label: 'Banheiros', icon: 'facility-banheiro' },
    { id: 'facility.escritorio', label: 'Escritório', icon: 'facility-escritorio' },
    { id: 'facility.almoxarifado', label: 'Almoxarif.', icon: 'facility-almoxarifado' },
    { id: 'facility.container', label: 'Container', icon: 'facility-container' },
    { id: 'yard.baia', label: 'Baia agreg.', icon: 'yard-baia' },
    { id: 'yard.central_concreto', label: 'C. concreto', icon: 'yard-central_concreto' },
    { id: 'yard.central_forma', label: 'C. formas', icon: 'yard-central_forma' },
    { id: 'yard.central_armacao', label: 'C. armação', icon: 'yard-central_armacao' },
    { id: 'yard.estacionamento', label: 'Estacion.', icon: 'yard-estacionamento' },
    { id: 'spot.carro', label: 'Vaga carro', icon: 'spot-carro' },
    { id: 'spot.moto', label: 'Vaga moto', icon: 'spot-moto' },
    { id: 'spot.bicicleta', label: 'Vaga bike', icon: 'spot-bicicleta' },
    { id: 'road.draw', label: 'Arruamento', icon: 'road' },
    { id: 'locacao.rect', label: 'Locação', icon: 'locacao' },
    { id: 'measure', label: 'Medir', icon: 'measure' },
    { id: 'delete', label: 'Apagar', icon: 'delete' },
    { id: 'align', label: 'Alinhar', icon: 'align' },
    { id: 'copy', label: 'Copiar', icon: 'copy' },
    { id: 'move', label: 'Mover', icon: 'move' },
  ],
  terraplenagem: [
    { id: 'select', label: 'Selecionar', icon: 'select' },
    { id: 'excavation.rect', label: 'Escavação', icon: 'excavation' },
    { id: 'excavation.draw', label: 'Irregular', icon: 'excavation-poly' },
    { id: 'measure', label: 'Medir', icon: 'measure' },
    { id: 'delete', label: 'Apagar', icon: 'delete' },
    { id: 'copy', label: 'Copiar', icon: 'copy' },
    { id: 'move', label: 'Mover', icon: 'move' },
  ],
  arquitetura: [
    { id: 'select', label: 'Selecionar', icon: 'select' },
    { id: 'room.draw', label: 'Cômodo', icon: 'room' },
    { id: 'floor.draw', label: 'Piso', icon: 'floor' },
    { id: 'wall.draw', label: 'Parede', icon: 'wall' },
    { id: 'ceiling.create', label: 'Forro', icon: 'ceiling' },
    { id: 'door.place', label: 'Porta', icon: 'door' },
    { id: 'window.place', label: 'Janela', icon: 'window' },
    { id: 'measure', label: 'Medir', icon: 'measure' },
    { id: 'delete', label: 'Apagar', icon: 'delete' },
    { id: 'align', label: 'Alinhar', icon: 'align' },
    { id: 'copy', label: 'Copiar', icon: 'copy' },
    { id: 'move', label: 'Mover', icon: 'move' },
  ],
  estrutural: [
    { id: 'select', label: 'Selecionar', icon: 'select' },
    { id: 'footing.place', label: 'Sapata', icon: 'footing' },
    { id: 'pile.place', label: 'Estaca', icon: 'pile' },
    { id: 'column.place', label: 'Pilar', icon: 'column' },
    { id: 'beam.draw', label: 'Viga', icon: 'beam' },
    { id: 'slab.draw', label: 'Laje', icon: 'slab' },
    { id: 'measure', label: 'Medir', icon: 'measure' },
    { id: 'delete', label: 'Apagar', icon: 'delete' },
    { id: 'align', label: 'Alinhar', icon: 'align' },
    { id: 'copy', label: 'Copiar', icon: 'copy' },
    { id: 'move', label: 'Mover', icon: 'move' },
  ],
}
