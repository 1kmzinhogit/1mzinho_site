import { NextResponse } from 'next/server'
import { CATALOG_API_URL } from '@/lib/catalog-api'

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const kitId = params.get('kitId') ?? ''
  const numeroPeito = params.get('numeroPeito') ?? ''
  if (!/^catalogo-lote-[a-f0-9-]{36}$/.test(kitId) || !/^[1-9][0-9]{0,9}$/.test(numeroPeito)) {
    return NextResponse.json({ erro: 'Lote ou número inválido.' }, { status: 400 })
  }
  try {
    const query = new URLSearchParams({ kitId, numeroPeito })
    const response = await fetch(CATALOG_API_URL + '/catalogo/numero-peito?' + query, { cache: 'no-store', signal: AbortSignal.timeout(8000) })
    const result = await response.json()
    return NextResponse.json({ disponivel: result.disponivel === true }, { status: response.status, headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ erro: 'Consulta indisponível.' }, { status: 502 })
  }
}
