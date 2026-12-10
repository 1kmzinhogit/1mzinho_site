type LotAvailability = {
  disponivel: boolean
  vagasRestantes: number
  dataFim?: string | null
  viradaPorData?: boolean
}

export function getLotUnavailableLabel(lot: LotAvailability, sharedAvailableSlots: number, now = Date.now()) {
  if (lot.viradaPorData !== false && lot.dataFim && Date.parse(lot.dataFim) <= now) {
    return 'Finalizado'
  }
  if (sharedAvailableSlots <= 0 || lot.vagasRestantes <= 0) return 'Esgotado'
  if (!lot.disponivel) return 'Indisponível'
  return null
}
