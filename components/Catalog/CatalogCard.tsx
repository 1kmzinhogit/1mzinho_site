'use client'

import Image from 'next/image'
import { useTeamSuggestions } from '@/hooks/useTeamSuggestions'
import { ChevronDown, CreditCard, FileText, Share2, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CATEGORY_LABELS, distanceLabel, resolveCatalogDistance, catalogQuotaAvailability, type CatalogCategory, type CatalogConfig } from './catalogRules'
import { raceSharePath } from '@/lib/race-share'
import { displayPhone, nationalPhone } from '@/lib/phone'
import './catalogCard.css'

export type CatalogLotStatus = {
  id: string; disponivel: boolean; vagasReservaveis: number; vagasRestantes: number
  motivoIndisponibilidade?: string; precos: Array<{ categoria: string; valor: number; vagasDisponiveis?: number | null }>
}
export type CatalogPurchase = {
  numeroPeito?: number
  kitId: string; distanciaPersonalizada: string; categoria: CatalogCategory; cupom?: string
  nomePessoa: string; email: string; cpf: string; contato: string; dataNascimento: string
  nomeNaCamisa: string; corCamisa: string; numeroCamisa: string; equipe: string
}
export type CatalogQuote = { total: number; codigoCupom: string; descontoCupom: number }
type Props = {
  config: CatalogConfig; version?: number; preview?: boolean; statuses?: CatalogLotStatus[] | null
  onCheckout?: (purchase: CatalogPurchase) => Promise<void>
  onQuote?: (kitId: string, categoria: CatalogCategory, cupom: string) => Promise<CatalogQuote>
}
const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

function CatalogGallery({ images, name }: { images: CatalogConfig['imagens']; name: string }) {
  const [index, setIndex] = useState(0)
  const [loaded, setLoaded] = useState<string[]>([])
  const [originals, setOriginals] = useState<string[]>([])
  if (!images.length) return <div className="catalog-card__placeholder">Envie a imagem do card</div>

  const active = index % images.length
  const pending = !loaded.includes(images[active].arquivo.url)
  const visible = pending ? images.findIndex(image => loaded.includes(image.arquivo.url)) : active
  return <div className="catalog-card__banner" aria-busy={pending}>
    {images.map(({ arquivo, alt, ajuste }, i) => {
      const selected = i === (visible < 0 ? active : visible)
      const optimize = /^https:\/\/api-1kmzinho\.onrender\.com\/catalogo\/midias\/[a-f0-9-]+$/i.test(arquivo.url)
        && !originals.includes(arquivo.url)
      return <Image key={arquivo.id + ':' + i} src={arquivo.url} fill sizes="360px"
        alt={selected ? alt || name : ''} aria-hidden={!selected}
        loading="lazy" fetchPriority={i === active ? 'auto' : 'low'}
        style={{ objectFit: ajuste, opacity: selected ? 1 : 0, pointerEvents: 'none' }}
        unoptimized={!optimize}
        onLoad={() => setLoaded(urls => urls.includes(arquivo.url) ? urls : [...urls, arquivo.url])}
        onError={optimize ? () => setOriginals(urls => [...urls, arquivo.url]) : undefined} />
    })}
    {images.length > 1 && <div className="catalog-card__gallery">
      <button type="button" aria-label="Imagem anterior" onClick={() => setIndex(i => (i - 1 + images.length) % images.length)}>‹</button>
      <span>{active + 1} / {images.length}</span>
      <button type="button" aria-label="Próxima imagem" onClick={() => setIndex(i => (i + 1) % images.length)}>›</button>
    </div>}
  </div>
}

export function CatalogCard({ config, version, preview = false, statuses = null, onCheckout, onQuote }: Props) {
  const [bib, setBib] = useState('')
  const [check, setCheck] = useState<{ key: string; available: boolean; message: string }>()
  const [kitId, setKitId] = useState(config.kits[0]?.id ?? '')
  const kit = config.kits.find(k => k.id === kitId) ?? config.kits[0]
  const [lotId, setLotId] = useState(kit?.lotes.find(l => l.ativo)?.id ?? kit?.lotes[0]?.id ?? '')
  const lot = kit?.lotes.find(l => l.id === lotId) ?? kit?.lotes.find(l => l.ativo) ?? kit?.lotes[0]
  const chooseBib = config.modoNumeroPeito === 'ESCOLHA'
  const bibKey = lot?.id + ':' + bib
  const validBib = /^[0-9]{1,10}$/.test(bib) && Number(bib) > 0 && Number(bib) <= 2147483647
  const checkedBib = check?.key === bibKey ? check : undefined
  useEffect(() => {
    if (!chooseBib || preview || !lot?.id || !validBib) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const query = new URLSearchParams({ kitId: lot.id, numeroPeito: String(Number(bib)) })
        const response = await fetch('/api/catalogo/numero-peito?' + query, { cache: 'no-store', signal: controller.signal })
        const data = await response.json()
        if (!response.ok) throw new Error()
        if (!controller.signal.aborted) setCheck({ key: bibKey, available: data.disponivel === true,
          message: data.disponivel ? 'Disponível. A reserva ocorre ao iniciar o pagamento.' : 'Número indisponível. Escolha outro.' })
      } catch {
        if (!controller.signal.aborted) setCheck({ key: bibKey, available: false, message: 'Falha na consulta. Digite o número novamente.' })
      }
    }, 400)
    return () => { clearTimeout(timer); controller.abort() }
  }, [chooseBib, preview, lot?.id, validBib, bibKey, bib])
  const status = statuses?.find(s => s.id === lot?.id)
  const prices = preview ? lot?.precos.filter(p => p.ativo) ?? [] : status?.precos ?? []
  const [category, setCategory] = useState<CatalogCategory>('MASCULINO')
  const selectedCategory = prices.some(p => p.categoria === category) ? category : prices[0]?.categoria as CatalogCategory | undefined
  const price = prices.find(p => p.categoria === selectedCategory)?.valor
  const [distance, setDistance] = useState('')
  const [customDistance, setCustomDistance] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const [showForm, setShowForm] = useState(false)
  const [documentsOpen, setDocumentsOpen] = useState(false)
  const [shareMessage, setShareMessage] = useState('')
  async function share() {
    if (preview) return
    const url = new URL(raceSharePath(config.slug, version), window.location.origin).href
    try {
      if (navigator.share) await navigator.share({ title: config.nome, url })
      else {
        await navigator.clipboard.writeText(url)
        setShareMessage('Link copiado!')
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === 'AbortError')) setShareMessage(url)
    }
  }
  const [team, setTeam] = useState('')
  const suggestions = useTeamSuggestions(preview || config.exibicao?.equipe === false || !showForm ? '' : config.nome, team)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [coupon, setCoupon] = useState('')
  const [applying, setApplying] = useState(false)
  const [quote, setQuote] = useState<(CatalogQuote & { scope: string }) | null>(null)
  const scope = `${lot?.id}:${selectedCategory}:${coupon.trim().toUpperCase()}`
  const validQuote = quote?.scope === scope ? quote : null
  if (!kit || !lot) return <article className="catalog-card">Adicione um kit e um lote para visualizar.</article>
  const display = config.exibicao ?? {}
  const showDistance = display.distanciaTopo ?? (config.distancia.modo === 'FIXA')
  const showSlots = display.vagas !== false
  const showShare = display.compartilhar !== false
  const unit = display.inscricao ? ' / inscrição' : ' / kit'
  const buyLabel = display.inscricao ? 'Inscrever-se' : 'Comprar Kit'
  const previewQuotas = preview ? catalogQuotaAvailability(config, []) : []
  const categorySlots = (category: string) => preview ? previewQuotas.find(q => q.loteId === lot.id && q.categoria === category)?.vagasDisponiveis : status?.precos.find(p => p.categoria === category)?.vagasDisponiveis
  const selectedSlots = selectedCategory ? categorySlots(selectedCategory) : undefined
  const selectedRule = lot.precos.find(p => p.categoria === selectedCategory)
  const needsQuota = selectedRule && (selectedRule.limiteVagas !== null || selectedRule.grupoVagas !== null)
  const available = preview ? lot.ativo : Boolean(status?.disponivel && status.vagasReservaveis > 0 && (!needsQuota || (selectedSlots !== undefined && selectedSlots !== null && selectedSlots > 0)))
  const hasOpenLot = config.kits.some(k => k.lotes.some(l => statuses?.some(s => s.id === l.id && s.disponivel && s.vagasReservaveis > 0)))
  const total = validQuote?.total ?? (price === undefined ? null : price + kit.taxaServico)

  const breakdown = price !== undefined && kit.taxaServico > 0 && (
    <span className="catalog-card__breakdown">
      {money(price)} + {money(kit.taxaServico)} de taxa{validQuote && ' − ' + money(validQuote.descontoCupom) + ' de desconto'}
    </span>
  )

  async function applyCoupon() {
    if (preview || busy || !onQuote || !lot || !selectedCategory || !coupon.trim()) return
    setApplying(true); setBusy(true); setError('')
    try { setQuote({ ...await onQuote(lot.id, selectedCategory, coupon.trim()), scope }) }
    catch (error) { setQuote(null); setError(error instanceof Error ? error.message : 'Não foi possível validar o cupom.') }
    finally { setApplying(false); setBusy(false) }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!showForm) {
      if (busy || (!preview && !hasOpenLot)) return
      if (!preview) {
        const phone = event.currentTarget.elements.namedItem('contato') as HTMLInputElement
        const cpf = event.currentTarget.elements.namedItem('cpf') as HTMLInputElement
        cpf.setCustomValidity(cpf.value.replace(/\D/g, '').length === 11 ? '' : 'Informe os 11 dígitos do CPF.')
        phone.setCustomValidity(nationalPhone(phone.value) ? '' : 'Informe o telefone com DDD.')
        if (!event.currentTarget.reportValidity()) return
      }
      dialog.current?.showModal()
      setShowForm(true)
      return
    }
    if (preview || !onCheckout || !kit || !lot || !selectedCategory || busy) return
    setError('')
    try {
      if (chooseBib && !checkedBib?.available) throw new Error('Escolha um número de peito disponível.')
      const distanceValue = config.distancia.modo === 'FIXA' ? undefined : distance === 'outro' || config.distancia.modo === 'LIVRE' ? customDistance : distance
      const chosenDistance = resolveCatalogDistance(config, distanceValue)
      if (!available) throw new Error('Este lote não está disponível. Atualize a página.')
      if (coupon.trim() && !validQuote) throw new Error('Aplique o cupom antes de continuar.')
      const form = new FormData(event.currentTarget)
      const text = (field: string) => String(form.get(field) ?? '').trim()
      if (text('email').toLowerCase() !== text('confirmEmail').toLowerCase()) throw new Error('Os e-mails não coincidem.')
      const cpf = text('cpf').replace(/\D/g, '')
      const contato = nationalPhone(text('contato'))
      if (cpf.length !== 11) throw new Error('Informe os 11 dígitos do CPF.')
      if (!contato) throw new Error('Informe o telefone com DDD.')
      const birth = text('dataNascimento')
      if (birth > new Date().toISOString().slice(0, 10)) throw new Error('A data de nascimento não pode estar no futuro.')
      setBusy(true)
      await onCheckout({ ...(chooseBib ? { numeroPeito: Number(bib) } : {}), kitId: lot.id, distanciaPersonalizada: chosenDistance, categoria: selectedCategory,
        nomePessoa: text('nome'), email: text('email'), cpf, contato, dataNascimento: birth,
        nomeNaCamisa: text('nome').split(/\s+/)[0] ?? '',
        corCamisa: kit.incluiCamisa ? text('corCamisa') : 'NAO SE APLICA',
        numeroCamisa: kit.incluiCamisa ? text('numeroCamisa') : '', equipe: text('equipe'),
        ...(validQuote ? { cupom: validQuote.codigoCupom } : {}) })
    } catch (error) { setError(error instanceof Error ? error.message : 'Falha ao iniciar pagamento.') }
    finally { setBusy(false) }
  }
  return (
    <article className="catalog-card" id={`corrida-${config.slug}`}>
      {showDistance && <div className="catalog-card__distance">{distanceLabel(config)}</div>}
      <CatalogGallery images={config.imagens} name={config.nome} />
      <h3>{config.nome || 'Nome da corrida'}</h3>
      <p className="catalog-card__description">{config.descricao || 'A descrição da corrida aparecerá aqui.'}</p>
      {config.observacoes && <div className="catalog-card__notes"><strong>Observações</strong><p>{config.observacoes}</p></div>}
      <div className="catalog-card__details">
        {showSlots && <span className="catalog-card__badge">{preview || status ? 'Lote disponível: ' + (preview ? lot.capacidade : status?.vagasReservaveis) + ' vagas' : 'Consultando disponibilidade…'}</span>}
        <strong>{config.modalidade === 'VIRTUAL' ? 'Corrida virtual' : 'Corrida presencial'}</strong>
        {config.local && <span>{config.local}</span>}
        {(config.data || config.hora) && <span>{config.data.split('-').reverse().join('/')}{config.hora && ` às ${config.hora}`}</span>}
        {display.organizacao !== false && config.organizador && <span>Organização: {config.organizador}</span>}
        {display.organizacao !== false && config.equipe && <span>Equipe: {config.equipe}</span>}
      </div>
      <div className="catalog-card__price">{total === null ? 'Preço indisponível' : money(total)}<small>{unit}</small>{breakdown}</div>
      <form className="catalog-card__form" onSubmit={submit}>
        <label>Nome completo<input placeholder="Seu nome completo" name="nome" autoComplete="name" required maxLength={160} disabled={busy || preview} /></label>
        <label>E-mail *<input placeholder="seu@email.com" name="email" type="email" autoComplete="email" required maxLength={200} disabled={busy || preview} /></label>
        <small>Use um e-mail que você acessa normalmente. Ele será necessário para consultar sua inscrição, receber o comprovante e solicitar reembolso, se necessário.</small>
        <label>Confirmar e-mail *<input placeholder="Digite o e-mail novamente" name="confirmEmail" type="email" required disabled={busy || preview} /></label>
        <label>CPF<input placeholder="000.000.000-00" name="cpf" onInput={e => e.currentTarget.setCustomValidity('')} inputMode="numeric" required maxLength={14} disabled={busy || preview} /></label>
        <label>Data de nascimento<input name="dataNascimento" type="date" required max={new Date().toISOString().slice(0, 10)} disabled={busy || preview} /></label>
        <label>Telefone / WhatsApp<input placeholder="(00) 00000-0000" name="contato" type="tel" autoComplete="tel" required maxLength={30}
          onInput={e => e.currentTarget.setCustomValidity('')}
          onBlur={e => { e.currentTarget.value = displayPhone(e.currentTarget.value) }} disabled={busy || preview} /></label>
        <button type="submit" className="catalog-card__buy" disabled={busy || (!preview && !hasOpenLot)}>
          <CreditCard size={18} />{preview || hasOpenLot ? buyLabel : status?.motivoIndisponibilidade || 'Inscrição indisponível'}
        </button>
        {(showShare || config.documentos.length > 0) && <div className="catalog-card__row">
          {showShare && <button type="button" onClick={share} aria-disabled={preview} title={preview ? 'Compartilhamento disponível após publicar' : undefined}><Share2 size={18} />Compartilhar</button>}
          {config.documentos.length > 0 && <button type="button" aria-expanded={documentsOpen} onClick={() => setDocumentsOpen(!documentsOpen)}>
            <FileText size={18} />PDFs<ChevronDown size={16} />
          </button>}
        </div>}
        {showShare && shareMessage && <span role="status">{shareMessage}</span>}
        {documentsOpen && <div className="catalog-card__documents">{config.documentos.map(doc => <a key={doc.arquivo.id} href={doc.arquivo.url} target="_blank" rel="noopener noreferrer">{doc.titulo} ↗</a>)}</div>}
        <dialog ref={dialog} aria-label={buyLabel} onCancel={event => { if (busy) event.preventDefault() }} onClose={() => { setShowForm(false); setError('') }}>
          <button type="button" className="catalog-card__close" aria-label="Fechar" disabled={busy} onClick={() => dialog.current?.close()}><X /></button>
          <h3>{config.nome || buyLabel}</h3>
          <fieldset disabled={!showForm}>
            <strong>{total === null ? 'Preço indisponível' : money(total) + unit}{breakdown}</strong>
            <div className="catalog-card__choices">
              {config.kits.length > 1 ? <>
                <strong>Escolha seu kit</strong>
                <div className="catalog-card__options">
                  {config.kits.map(k => <button type="button" key={k.id} disabled={busy} aria-pressed={kit.id === k.id}
                    onClick={() => { setKitId(k.id); setLotId(k.lotes.find(l => l.ativo)?.id ?? k.lotes[0]?.id ?? ''); setError(''); setQuote(null) }}>
                    {k.nome || 'Kit sem nome'}
                  </button>)}
                </div>
              </> : !display.inscricao && <strong>{kit.nome}</strong>}
              {!showDistance && config.distancia.modo === 'FIXA' && <span>Percurso de {distanceLabel(config)}</span>}
              {kit.lotes.length > 1 ? <label>Lote<select value={lot.id} onChange={e => { setLotId(e.target.value); setError('') }} disabled={busy}>
                {kit.lotes.map(l => <option key={l.id} value={l.id}>{l.nome || 'Lote sem nome'}{!l.ativo ? ' (inativo)' : ''}</option>)}
              </select></label> : <span>{lot.nome}</span>}
              <strong>Categoria</strong>
              <div className="catalog-card__options" role="group" aria-label="Categoria">
                {!prices.length && <span>Sem preços disponíveis</span>}
                {prices.map(p => <button key={p.categoria} type="button" disabled={busy}
                  aria-pressed={selectedCategory === p.categoria} onClick={() => { setCategory(p.categoria as CatalogCategory); setError('') }}>
                  {CATEGORY_LABELS[p.categoria as CatalogCategory] ?? p.categoria}
                  <span>{money(p.valor + kit.taxaServico)}{showSlots && categorySlots(p.categoria) != null && ' · ' + categorySlots(p.categoria) + ' vagas'}</span>
                </button>)}
              </div>
              {config.distancia.modo !== 'FIXA' && <>
                {config.distancia.modo === 'LISTA' && <label>Qual distância você quer correr?<select value={distance} onChange={e => setDistance(e.target.value)} disabled={busy}>
                  <option value="">Selecione a distância</option>
                  {config.distancia.opcoesKm.map(km => <option key={km} value={km}>{km} km</option>)}
                  {config.distancia.permitirOutra && <option value="outro">Outro percurso</option>}
                </select></label>}
                {(config.distancia.modo === 'LIVRE' || distance === 'outro') && (
                  <label>Distância personalizada
                    <span className="catalog-card__km">
                      <input type="text" inputMode="decimal" required pattern="[0-9]+([.,][0-9]{1,3})?"
                        title="Digite apenas o número, como 5 ou 5,5" placeholder="Ex.: 5"
                        value={customDistance} onChange={e => setCustomDistance(e.target.value)} disabled={busy} />
                      <span>km</span>
                    </span>
                  </label>
                )}
              </>}
            </div>
            {showSlots && <p className="catalog-card__hint">{preview ? `${lot.capacidade} vagas no lote` : status ? `${status.vagasReservaveis} vagas disponíveis` : 'Consultando disponibilidade…'}</p>}
            {showSlots && needsQuota && <p className="catalog-card__hint">{selectedSlots ?? '…'} vagas {selectedRule?.grupoVagas ? `compartilhadas no grupo ${config.gruposVagas.find(group => group.id === selectedRule.grupoVagas)?.nome ?? ''}` : 'para esta categoria neste lote'}.</p>}
            {(display.numero !== false || chooseBib) && <p className="catalog-card__hint">{chooseBib ? 'Escolha seu número de peito na inscrição.' : config.modoNumeroPeito === 'ENTREGA' ? 'A organização atribuirá seu número de peito na retirada do kit.' : 'Seu número de peito será o número da inscrição.'}</p>}
            {display.camisa !== false && <p className="catalog-card__hint">{kit.incluiCamisa ? 'Inclui camisa.' : 'Não inclui camisa.'}</p>}
            {chooseBib && <label>Número de peito
              <input name="numeroPeito" required inputMode="numeric" pattern="[0-9]+" maxLength={10} value={bib} disabled={busy || preview}
                onChange={e => { setBib(e.target.value); setCheck(undefined); setError('') }} />
              <small role="status">{preview ? 'A disponibilidade será consultada no site.' : !bib ? 'Digite um número inteiro positivo.' : !validBib ? 'Número inválido.' : checkedBib?.message ?? 'Consultando disponibilidade…'}</small>
            </label>}
            {display.equipe !== false && <label>Equipe ou assessoria (opcional)
              <input name="equipe" list={suggestions.id} onChange={e => setTeam(e.target.value)} placeholder="Digite ou escolha uma sugestão" maxLength={160} disabled={busy || preview} />
              {suggestions.options}
            </label>}
            {kit.incluiCamisa && <>
              <label>Tamanho da camisa<select name="numeroCamisa" required disabled={busy || preview}>{kit.tamanhos.map(s => <option key={s}>{s}</option>)}</select></label>
              <label>Cor da camisa<select name="corCamisa" required disabled={busy || preview}>{kit.cores.map(c => <option key={c.cor} value={c.nome}>{c.nome}</option>)}</select></label>
            </>}
            {display.cupom !== false && <>
              <label htmlFor={`coupon-${config.slug}`}>Cupom de desconto</label>
              <div className="catalog-card__coupon">
                <input id={`coupon-${config.slug}`} placeholder="Digite seu cupom" autoComplete="off" maxLength={40}
                  disabled={busy || preview} value={coupon}
                  onChange={e => { setCoupon(e.target.value); setQuote(null); setError('') }}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      if (!validQuote) void applyCoupon()
                    }
                  }} />
                {validQuote ? (
                  <button type="button" className="catalog-card__remove" disabled={busy}
                    onClick={() => { setCoupon(''); setQuote(null); setError('') }}>Remover</button>
                ) : (
                  <button type="button" disabled={busy || preview || !coupon.trim() || !selectedCategory}
                    onClick={() => void applyCoupon()}>{applying ? 'Validando…' : 'Aplicar'}</button>
                )}
              </div>
              {validQuote && <p className="catalog-card__discount" role="status">
                Desconto de {money(validQuote.descontoCupom)} · Total {money(validQuote.total)}
              </p>}
            </>}
            <p className="catalog-card__hint">Confira kit, distância e total antes de continuar. O pagamento abre no Mercado Pago.</p>
            {!preview && !available && <p role="status">{status?.motivoIndisponibilidade || 'Inscrição indisponível para esta opção.'}</p>}
            {error && <p className="catalog-card__error" role="alert">{error}</p>}
            <button type="submit" className="catalog-card__action" disabled={busy || preview || !available || (chooseBib && !checkedBib?.available)}>{preview ? 'Pagamento desativado na prévia' : busy ? 'Processando…' : `Ir para pagamento${total === null ? '' : ` · ${money(total)}`}`}</button>
            <button type="button" className="catalog-card__secondary" disabled={busy} onClick={() => dialog.current?.close()}>Voltar ao card</button>
          </fieldset>
        </dialog>
      </form>
    </article>
  )
}
