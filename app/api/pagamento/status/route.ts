import { NextResponse } from 'next/server'

const API_BASE_URL = (process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'https://api-1kmzinho.onrender.com').replace(/\/$/, '')
export const dynamic = 'force-dynamic'
const headers = { 'Cache-Control': 'no-store' }
const paymentStatuses = new Set(['PENDENTE', 'APROVADO', 'REJEITADO', 'CANCELADO'])

export async function GET(request: Request) {
  const referencia = new URL(request.url).searchParams.get('referencia') ?? ''
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(referencia)) {
    return NextResponse.json({ erro: 'Referência inválida.' }, { status: 400, headers })
  }
  try {
    const response = await fetch(`${API_BASE_URL}/pagamentos/status?${new URLSearchParams({ referencia })}`, {
      cache: 'no-store', signal: AbortSignal.any([request.signal, AbortSignal.timeout(15000)]),
    })
    if (!response.ok) {
      return NextResponse.json({ erro: 'Não foi possível verificar o pagamento agora.' }, {
        status: response.status === 404 ? 404 : 502, headers,
      })
    }
    const data = await response.json()
    if (!data || !paymentStatuses.has(data.status)) {
      return NextResponse.json({ erro: 'Resposta de pagamento inválida.' }, { status: 502, headers })
    }
    return NextResponse.json({ status: data.status }, { headers })
  } catch {
    return NextResponse.json({ erro: 'Não foi possível verificar o pagamento agora.' }, { status: 503, headers })
  }
}
