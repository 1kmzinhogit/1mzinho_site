import { CATALOG_API_URL } from '@/lib/catalog-api'

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const nomeEvento = params.get('nomeEvento') ?? ''
  const busca = params.get('busca')?.trim() ?? ''
  if (!nomeEvento || nomeEvento.length > 160 || busca.length < 2 || busca.length > 64) return Response.json([])
  try {
    const query = new URLSearchParams({ nomeEvento, busca })
    const response = await fetch(`${CATALOG_API_URL}/catalogo/equipes?${query}`, { signal: AbortSignal.timeout(5000) })
    return Response.json(response.ok ? await response.json() : [])
  } catch {
    return Response.json([])
  }
}
