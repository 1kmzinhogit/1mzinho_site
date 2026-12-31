import sharp from 'sharp'
import { CATALOG_API_URL } from '@/lib/catalog-api'
import { SHARE_HEIGHT, SHARE_WIDTH } from '@/lib/race-share'

export const runtime = 'nodejs'

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  const match = /^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})\.jpg$/i.exec(file)
  if (!match) return new Response(null, { status: 404 })

  try {
    // Aceita apenas IDs de mídia da API do catálogo, nunca URLs externas.
    const source = await fetch(`${CATALOG_API_URL}/catalogo/midias/${match[1]}`, {
      redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(10000),
    })
    if (!source.ok) return new Response(null, { status: source.status === 404 ? 404 : 502 })
    if (!/^image\/(jpeg|webp|png)\b/i.test(source.headers.get('content-type') ?? '')) {
      return new Response(null, { status: 415 })
    }

    const image = sharp(await source.arrayBuffer(), { limitInputPixels: 12_000_000 })
      .autoOrient()
      .resize(SHARE_WIDTH, SHARE_HEIGHT, { fit: 'contain', background: '#081638' })
      .flatten({ background: '#081638' })
    let jpeg = await image.jpeg({ quality: 82, mozjpeg: true }).toBuffer()
    for (const quality of [70, 55, 40]) {
      if (jpeg.length <= 250_000) break
      jpeg = await image.jpeg({ quality, mozjpeg: true }).toBuffer()
    }
    return new Response(new Uint8Array(jpeg), {
      headers: {
        'Content-Type': 'image/jpeg',
        'Content-Length': String(jpeg.length),
        'Cache-Control': 'public, max-age=86400, s-maxage=2592000, stale-while-revalidate=86400',
      },
    })
  } catch {
    return new Response(null, { status: 502, headers: { 'Cache-Control': 'no-store' } })
  }
}
