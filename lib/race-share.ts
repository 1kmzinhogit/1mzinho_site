import type { CatalogConfig } from '@/components/Catalog/catalogRules'

export const SHARE_WIDTH = 1200
export const SHARE_HEIGHT = 675

export function raceSharePath(slug: string, version?: number) {
  const path = '/corrida/' + encodeURIComponent(slug)
  return version ? `${path}?v=${version}-banner1` : path
}

export function catalogBannerPath(config: Pick<CatalogConfig, 'compartilhamento' | 'imagens'>) {
  const media = config.compartilhamento ?? config.imagens[0]?.arquivo
  return media ? `/api/banner/${media.id}.jpg` : undefined
}
