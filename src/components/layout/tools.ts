/** Toolbar order; the number key shortcut is the 1-based position. */
export const TOOLS = [
  { id: 'select', label: 'Selecionar', icon: 'select' },
  { id: 'room.draw', label: 'Cômodo', icon: 'room' },
  { id: 'floor.draw', label: 'Piso', icon: 'floor' },
  { id: 'wall.draw', label: 'Parede', icon: 'wall' },
  { id: 'ceiling.create', label: 'Forro', icon: 'ceiling' },
  { id: 'door.place', label: 'Porta', icon: 'door' },
  { id: 'window.place', label: 'Janela', icon: 'window' },
  { id: 'measure', label: 'Medir', icon: 'measure' },
  { id: 'delete', label: 'Apagar', icon: 'delete' },
] as const
