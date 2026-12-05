import { NextResponse } from 'next/server'
import { CATALOG_API_URL } from '@/lib/catalog-api'
import type { CatalogLotStatus } from '@/components/Catalog/CatalogCard'
import type { CatalogQuotaAvailability } from '@/components/Catalog/catalogRules'

export async function GET() {
  try {
    const [catalog, status, availability] = await Promise.all([
      fetch(`${CATALOG_API_URL}/catalogo/corridas`, { cache: 'no-store', signal: AbortSignal.timeout(15000) }),
      fetch(`${CATALOG_API_URL}/lotes/status`, { cache: 'no-store', signal: AbortSignal.timeout(15000) }),
      fetch(`${CATALOG_API_URL}/catalogo/disponibilidade`, { cache: 'no-store', signal: AbortSignal.timeout(15000) }),
    ])
    // Existing static cards keep their own status flow. Never invent availability here.
    if (!catalog.ok || !status.ok || !availability.ok) return NextResponse.json({ erro: 'Não foi possível atualizar as próximas corridas.' }, { status: 502 })
    const events = await catalog.json()
    const lots = await status.json()
    const quotas = await availability.json() as { categorias: CatalogQuotaAvailability[] }
    const remaining = new Map(quotas.categorias.map(quota => [`${quota.loteId}:${quota.categoria}`, quota.vagasDisponiveis]))
    const items = (Array.isArray(lots) ? lots : lots.lotes ?? []) as CatalogLotStatus[]
    return NextResponse.json({ eventos: events.eventos, lotes: items.map(lot => ({ ...lot, precos: lot.precos.map(price => ({ ...price, vagasDisponiveis: remaining.get(`${lot.id}:${price.categoria}`) ?? null })) })) }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ erro: 'Não foi possível atualizar as próximas corridas.' }, { status: 502 })
  }
}
