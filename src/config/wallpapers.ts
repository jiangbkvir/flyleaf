import type { WallpaperItem } from '@/types'
import { publicAsset } from '@/lib/platform/runtime'

const officialSeeds: Array<[string, string, string]> = [
  ['dawn-ridge', '晨雾山脊', '山川'],
  ['alpine-lake', '高山湖泊', '湖泊'],
  ['coast-dusk', '海岸暮色', '海岸'],
  ['forest-mist', '松林晨雾', '森林'],
  ['desert-dune', '沙丘曲线', '荒漠'],
  ['snow-field', '雪原微光', '雪景'],
  ['autumn-lane', '秋日小径', '秋色'],
  ['star-hill', '星野山丘', '星空'],
  ['aurora-veil', '极光薄纱', '抽象'],
  ['dusk-mesh', '暮色网格', '抽象'],
  ['tide-line', '潮汐线', '抽象'],
  ['ember', '余烬', '抽象'],
  ['paper-moon', '纸月', '极简'],
  ['glass-garden', '玻璃花园', '抽象'],
  ['ink-flow', '墨流', '极简'],
  ['lime-haze', '青柠薄雾', '极简'],
]

export const OFFICIAL_WALLPAPERS: WallpaperItem[] = officialSeeds.map(
  ([id, title, tag], index) => ({
    key: `official:${id}`,
    kind: 'official',
    id,
    title,
    tag,
    subtitle: `扉页官方 · ${String(index + 1).padStart(2, '0')}`,
    url: publicAsset(`/wallpapers/official/${id}.svg`),
    poster: publicAsset(`/wallpapers/official/${id}.svg`),
  }),
)

const mintabSeeds: Array<[string, 'png' | 'jpg']> = [
  ['v1', 'png'],
  ['v2', 'png'],
  ['v3', 'png'],
  ['v4', 'jpg'],
  ['v6', 'jpg'],
  ['v7', 'jpg'],
  ['vm1', 'png'],
  ['vm2', 'png'],
  ['vm3', 'png'],
  ['vm4', 'png'],
  ['vm5', 'png'],
]

const ijijianSeeds: Array<[string, 'shipin' | 'background']> = [
  ['dong1', 'shipin'],
  ['dong2', 'shipin'],
  ['dong3', 'shipin'],
  ['dong5', 'shipin'],
  ['dong6', 'shipin'],
  ['dong7', 'shipin'],
  ['dong8', 'shipin'],
  ['dong9', 'shipin'],
  ['dong10', 'shipin'],
  ['dong11', 'shipin'],
  ['dong12', 'shipin'],
  ['dong13', 'shipin'],
  ['dong15', 'shipin'],
  ['dong16', 'shipin'],
  ['dong17', 'shipin'],
  ['dong18', 'shipin'],
  ['dong19', 'shipin'],
  ['dong20', 'background'],
  ['dong21', 'background'],
  ['dong22', 'background'],
]

export const DYNAMIC_WALLPAPERS_ENABLED = true

const dynamicSeeds = [
  ...mintabSeeds.map(([id, posterExtension]) => ({
    key: `dynamic:${id}`,
    id,
    url: publicAsset(`/wallpapers/dynamic/video/${id}.mp4`),
    poster: publicAsset(`/wallpapers/dynamic/poster/${id}.${posterExtension}`),
  })),
  ...ijijianSeeds.map(([id]) => ({
    key: `dynamic:ijijian:${id}`,
    id: `ijijian:${id}`,
    url: publicAsset(`/wallpapers/dynamic/video/${id}.mp4`),
    poster: publicAsset(`/wallpapers/dynamic/poster/${id}.webp`),
  })),
]

export const DYNAMIC_WALLPAPERS: WallpaperItem[] = dynamicSeeds.map(
  (seed, index) => ({
    ...seed,
    kind: 'dynamic',
    title: `动态 ${String(index + 1).padStart(2, '0')}`,
    tag: '动态',
    subtitle: 'MP4 · 静音循环',
  }),
)

export const COLOR_WALLPAPERS: WallpaperItem[] = [
  ['#5DB31F', '青柠'],
  ['#FF5B1F', '活力橙'],
  ['#E89B0C', '琥珀'],
  ['#EC4466', '樱桃'],
  ['#8B5CF6', '葡萄'],
  ['#2F7BF6', '海蓝'],
  ['#0FA595', '青碧'],
  ['#F2EFE8', '雾白'],
  ['#2B2E33', '石墨'],
  ['#DCE7EA', '海盐'],
].map(([color, title]) => ({
  key: `color:${color.toLowerCase()}`,
  kind: 'color',
  id: color,
  title,
  color,
  subtitle: color.toUpperCase(),
}))

export function findWallpaperItem(kind: string, id: string) {
  const pool =
    kind === 'official'
      ? OFFICIAL_WALLPAPERS
      : kind === 'dynamic'
        ? DYNAMIC_WALLPAPERS
        : kind === 'color'
          ? COLOR_WALLPAPERS
          : []
  return pool.find((item) => item.id === id || item.key === `${kind}:${id}`)
}
