import type { Metadata, Viewport } from 'next'
import { connection } from 'next/server'
import { Geist, Geist_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import StyledComponentsRegistry from '@/lib/styled-registry'
import './globals.css'

const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

const siteMetadata: Metadata = {
  description: 'Inscreva-se na maior corrida de rua do ano. Escolha sua distância, garanta seu kit e participe do 1kmzinho!',
  generator: 'v0.app',
  keywords: ['corrida', 'corrida de rua', 'maratona', 'running', '1kmzinho', 'esporte'],
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export async function generateMetadata(): Promise<Metadata> {
  await connection()
  const year = new Intl.DateTimeFormat('pt-BR', { year: 'numeric', timeZone: 'America/Sao_Paulo' }).format(new Date())
  return { ...siteMetadata, title: `1kmzinho | Corrida de Rua ${year}` }
}

export const viewport: Viewport = {
  themeColor: '#0a0a0a',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-BR" data-scroll-behavior="smooth">
      <body className="font-sans antialiased">
        <StyledComponentsRegistry>
          {children}
        </StyledComponentsRegistry>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
