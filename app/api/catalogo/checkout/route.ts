import { nationalPhone } from '@/lib/phone'
import { NextResponse } from 'next/server'
import { CATALOG_API_URL } from '@/lib/catalog-api'

export async function POST(request: Request) {
  try {
    const input = await request.json()
    if (typeof input?.kitId !== 'string' || !/^catalogo-lote-[a-f0-9-]{36}$/.test(input.kitId)) return NextResponse.json({ erro: 'Lote inválido.' }, { status: 400 })
    const fields = ['kitId', 'distanciaPersonalizada', 'categoria', 'cupom', 'nomePessoa', 'email', 'cpf', 'contato', 'dataNascimento', 'nomeNaCamisa', 'corCamisa', 'numeroCamisa', 'equipe']
    const payload = Object.fromEntries(fields.filter(field => typeof input[field] === 'string').map(field => [field, input[field]]))
    payload.contato = nationalPhone(payload.contato ?? '')
    if (!payload.contato) return NextResponse.json({ erro: 'Informe o telefone com DDD.' }, { status: 400 })
    if (typeof input.numeroPeito === 'number') payload.numeroPeito = input.numeroPeito
    const response = await fetch(`${CATALOG_API_URL}/checkout`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      signal: AbortSignal.timeout(30000),
    })
    const result = await response.json()
    return NextResponse.json(response.ok ? { linkPagamento: result.linkPagamento } : { erro: result.erro ?? 'Não foi possível iniciar o pagamento.' }, { status: response.status })
  } catch {
    return NextResponse.json({ erro: 'Não foi possível iniciar o pagamento. Consulte suas compras antes de tentar novamente.' }, { status: 502 })
  }
}
