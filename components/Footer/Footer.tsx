'use client'

import Link from 'next/link'
import { useState } from 'react'
import { eventInfo } from '@/data/race-data'
import { FooterWrapper, Container, FooterContent, Logo, About, FooterNav, Policies, Divider, Copyright } from './Style'

export default function Footer() {
  const [aboutOpen, setAboutOpen] = useState(false)

  return (
    <FooterWrapper>
      <Container>
        <FooterContent>
          <Logo>
            <strong>1km</strong>zinho
          </Logo>

          <FooterNav aria-label="Navegação do rodapé">
            <a href="#inicio">Início</a>
            <button
              type="button"
              aria-expanded={aboutOpen}
              aria-controls="sobre"
              onClick={() => setAboutOpen((open) => !open)}
            >
              Sobre
            </button>
            <a href="#corridas">Corridas</a>
            <a href="#local">Local</a>
            <a href="#contato">Contato</a>
          </FooterNav>

          <div id="sobre" hidden={!aboutOpen}>
          <About aria-labelledby="sobre-titulo">
            <h2 id="sobre-titulo">Sobre o 1kmzinho</h2>
            <p>
              O 1kmzinho conecta você a corridas de rua e desafios virtuais.
              Aqui você encontra eventos, escolhe seu desafio e faz sua inscrição
              para dar o próximo passo na corrida.
            </p>
          </About>
          <Policies aria-label="Regras, privacidade e direitos">
            <details>
              <summary>Termos de uso e regras de participação</summary>
              <div>
                <p>
                  Use o 1kmzinho para consultar eventos e realizar inscrições com dados
                  verdadeiros e atualizados. Não utilize dados de outras pessoas sem
                  autorização nem tente fraudar inscrições ou pagamentos.
                </p>
                <p>
                  Antes de se inscrever, confira modalidade, data, local, valores, taxas,
                  disponibilidade e itens do kit. Leia o regulamento do evento para
                  conhecer as condições de participação, idade mínima, retirada de kits
                  e orientações de segurança. Nos desafios virtuais, confira também as
                  regras de registro das atividades.
                </p>
                <p>
                  Acompanhe a confirmação do pagamento e o status da inscrição.
                  Alterações no evento e regras específicas devem ser verificadas nas
                  informações e nos canais da organização responsável.
                </p>
              </div>
            </details>
            <details>
              <summary>Cancelamentos, reembolsos e atendimento</summary>
              <div>
                <p>
                  Consulte sua inscrição em <Link href="/pagamento/minhas-compras">Minhas compras</Link>,
                  usando o CPF e o e-mail informados no pedido. Nessa área você pode
                  consultar as condições apresentadas e solicitar reembolso quando disponível.
                </p>
                <p>
                  Para dúvidas, correção de dados ou problemas com uma solicitação,
                  entre em contato pelo e-mail{' '}
                  <a href={`mailto:${eventInfo.contact.email}`}>{eventInfo.contact.email}</a>.
                  Informe o evento e o número do pedido, sem enviar senhas ou dados
                  completos de cartão. Os procedimentos do evento não afastam os
                  direitos previstos na legislação aplicável.
                </p>
              </div>
            </details>
            <details>
              <summary>Privacidade e dados pessoais</summary>
              <div>
                <p>
                  A inscrição solicita dados de identificação e contato, como nome,
                  CPF e e-mail, além das informações necessárias ao evento e ao kit
                  escolhido. Esses dados são utilizados no cadastro da inscrição,
                  processamento do pedido e atendimento ao participante.
                  O processamento do pagamento envolve o Mercado Pago e suas
                  próprias condições de uso e privacidade.
                </p>
                <p>
                  Para pedir informações sobre o tratamento dos seus dados, acesso,
                  correção ou exclusão, fale com{' '}
                  <a href={`mailto:${eventInfo.contact.email}`}>{eventInfo.contact.email}</a>.
                  Cada solicitação deve observar as hipóteses e obrigações de
                  conservação previstas na legislação. Saiba mais sobre seus direitos na{' '}
                  <a href="https://www.gov.br/lncc/pt-br/centrais-de-conteudo/campanhas-de-conscientizacao/campanha-lgpd/2024/campanha-lgpd-quais-sao-os-direitos-dos-titulares-de-dados-pessoais"
                    target="_blank" rel="noopener noreferrer">orientação oficial sobre a LGPD</a>.
                </p>
              </div>
            </details>
            <details>
              <summary>Direitos autorais e uso do conteúdo</summary>
              <div>
                <p>
                  A marca 1kmzinho e os conteúdos do site são protegidos pelos direitos
                  de seus respectivos titulares. Marcas, imagens e regulamentos de
                  eventos e parceiros pertencem aos seus responsáveis.
                  Para reproduzir ou usar materiais, solicite autorização ao titular,
                  ressalvados os usos permitidos por lei.
                </p>
                <p>
                  Para comunicar uso indevido de conteúdo ou solicitar esclarecimentos,
                  entre em contato pelo e-mail{' '}
                  <a href={`mailto:${eventInfo.contact.email}`}>{eventInfo.contact.email}</a>.
                </p>
              </div>
            </details>
          </Policies>
          </div>
          
          <Divider />
          
          <Copyright>
            &copy; {new Date().getFullYear()} 1kmzinho. Todos os direitos reservados.
          </Copyright>
        </FooterContent>
      </Container>
    </FooterWrapper>
  )
}
