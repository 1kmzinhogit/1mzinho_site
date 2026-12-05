import type { CatalogEvent } from '@/components/Catalog/catalogRules'

export const CATALOG_API_URL = (process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'https://api-1kmzinho.onrender.com').replace(/\/+$/, '')
export async function getPublishedCatalogRace(slug: string): Promise<CatalogEvent | null> {
  const response = await fetch(`${CATALOG_API_URL}/catalogo/corridas/${encodeURIComponent(slug)}`, { cache: 'no-store', signal: AbortSignal.timeout(10000) })
  if (response.status === 404) return null
  if (!response.ok) throw new Error('Não foi possível consultar a corrida.')
  return await response.json() as CatalogEvent
}
