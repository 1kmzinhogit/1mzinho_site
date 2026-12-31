import type { Metadata } from 'next'
import { catalogBannerPath, raceSharePath, SHARE_HEIGHT, SHARE_WIDTH } from '@/lib/race-share'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { raceKits } from '@/data/race-data'
import RaceRedirect from './RaceRedirect'
import { getPublishedCatalogRace } from '@/lib/catalog-api'

async function resolveRace(slug: string) {
  // Static races always retain their existing data, rules and share links.
  const fixed = raceKits.find(item => item.id === slug)
  if (fixed) return fixed
  const event = await getPublishedCatalogRace(slug)
  if (!event) return null
  const race = event.config
  return { id: race.slug, raceName: race.nome, description: race.descricao,
    img: race.imagens[0]?.arquivo.url, gallery: race.imagens.map(image => image.arquivo.url),
    shareImg: catalogBannerPath(race), shareVersion: event.versao, catalog: true as const }
}

type RacePageProps = {
  params: Promise<{ slug: string }>
}

async function getOrigin() {
  const requestHeaders = await headers()
  const host = requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host')
  const protocol = requestHeaders.get('x-forwarded-proto') ?? (host?.includes('localhost') ? 'http' : 'https')

  return host ? `${protocol}://${host}` : 'http://localhost:3000'
}

export async function generateMetadata({ params }: RacePageProps): Promise<Metadata> {
  const { slug } = await params
  const race = await resolveRace(slug)

  if (!race) {
    return { title: 'Corrida não encontrada | 1kmzinho' }
  }

  const origin = await getOrigin()
  const shareImage = race.shareImg ?? race.gallery?.[0] ?? race.img
  const image = shareImage ? new URL(shareImage, origin) : undefined
  if (image && race.shareVersion && !('catalog' in race)) image.searchParams.set('v', String(race.shareVersion))
  const imageUrl = image?.toString()
  const pageUrl = `${origin}/corrida/${race.id}`
  const sharePageUrl = 'catalog' in race ? new URL(raceSharePath(race.id, race.shareVersion), origin).href
    : race.shareVersion ? pageUrl + '?v=' + race.shareVersion : pageUrl
  const title = `${race.raceName} | 1kmzinho`

  const description = Array.from(race.description.replace(/\s+/g, ' ').trim()).slice(0, 200).join('')

  return {
    title,
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      title,
      description,
      url: sharePageUrl,
      siteName: '1kmzinho',
      type: 'website',
      images: imageUrl ? [{
        url: imageUrl,
        secureUrl: imageUrl.startsWith('https:') ? imageUrl : undefined,
        width: 'catalog' in race ? SHARE_WIDTH : 1344,
        height: 'catalog' in race ? SHARE_HEIGHT : 756,
        type: 'catalog' in race || race.shareImg ? 'image/jpeg' : undefined,
        alt: race.raceName,
      }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: imageUrl ? [imageUrl] : [],
    },
  }
}

export default async function RacePage({ params }: RacePageProps) {
  const { slug } = await params
  const race = await resolveRace(slug)

  if (!race) notFound()

  return <RaceRedirect slug={race.id} />
}
