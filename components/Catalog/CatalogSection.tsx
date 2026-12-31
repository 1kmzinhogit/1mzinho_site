'use client'

import { useCallback, useEffect, useState } from 'react'
import { CatalogCard, type CatalogLotStatus, type CatalogPurchase, type CatalogQuote } from './CatalogCard'
import type { CatalogEvent } from './catalogRules'
import './catalogSection.css'

export default function CatalogSection() {
  const [events, setEvents] = useState<CatalogEvent[]>([])
  const [statuses, setStatuses] = useState<CatalogLotStatus[] | null>(null)
  const [error, setError] = useState('')
  const refresh = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch('/api/catalogo/corridas', { cache: 'no-store', signal })
      const payload = await response.json()
      if (!response.ok || !Array.isArray(payload.eventos) || !Array.isArray(payload.lotes)) throw new Error('Não foi possível atualizar as próximas corridas.')
      setEvents(payload.eventos)
      setStatuses(payload.lotes)
      setError('')
    } catch (error) {
      if (signal?.aborted) return
      setStatuses(null)
      setError(error instanceof Error ? error.message : 'Não foi possível atualizar as próximas corridas.')
    }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    void refresh(controller.signal)
    const interval = window.setInterval(() => void refresh(controller.signal), 15000)
    const focus = () => void refresh(controller.signal)
    window.addEventListener('focus', focus)
    return () => { controller.abort(); window.clearInterval(interval); window.removeEventListener('focus', focus) }
  }, [refresh])
  const foundHash = events.some(e => windowHashMatches(e.config.slug))
  useEffect(() => {
    if (!foundHash) return
    const frame = requestAnimationFrame(() => document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: 'start' }))
    return () => cancelAnimationFrame(frame)
  }, [foundHash])
  async function checkout(purchase: CatalogPurchase) {
    const response = await fetch('/api/catalogo/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(purchase) })
    const result = await response.json()
    if (!response.ok) { void refresh(); throw new Error(result.erro ?? 'Não foi possível iniciar o pagamento.') }
    const link = new URL(result.linkPagamento)
    if (link.protocol !== 'https:' || !['mercadopago.com.br', 'mercadopago.com', 'mpago.la'].some(host => link.hostname === host || link.hostname.endsWith(`.${host}`))) throw new Error('O pagamento não retornou um endereço válido.')
    window.location.assign(link.href)
  }
  async function quote(kitId: string, categoria: string, cupom: string): Promise<CatalogQuote> {
    const response = await fetch('/api/cupons/validar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kitId, categoria, cupom }) })
    const payload = await response.json()
    if (!response.ok) throw new Error(payload.erro ?? 'Cupom inválido.')
    return payload
  }

  return <section id="corridas" className="catalog-section" aria-labelledby="catalog-heading"><div className="catalog-section__container">
    <h2 id="catalog-heading">Próximas corridas</h2><p>{events.length ? 'Escolha seu evento, percurso e kit.' : error ? null : statuses ? 'Nenhuma corrida disponível no momento.' : 'Carregando corridas...'}</p>
    {error && <div className="catalog-section__error" role="alert">{error} <button type="button" onClick={() => void refresh()}>Tentar novamente</button></div>}
    <div className="catalog-section__grid">{events.map(event => <div key={event.id}>
      <CatalogCard key={`${event.id}:${event.versao}`} config={event.config} version={event.versao} statuses={statuses} onCheckout={checkout} onQuote={quote} />
    </div>)}</div>
  </div></section>
}
function windowHashMatches(slug: string) { return typeof window !== 'undefined' && window.location.hash === `#corrida-${slug}` }
