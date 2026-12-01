import { z } from 'zod'

export const wallpaperKindSchema = z.enum([
  'official',
  'bing',
  'dynamic',
  'color',
  'custom-image',
  'custom-video',
])

export const wallpaperStateSchema = z.object({
  kind: wallpaperKindSchema,
  id: z.string().min(1),
  url: z.string().optional(),
  poster: z.string().optional(),
  color: z.string().optional(),
  title: z.string().optional(),
})

export const favoriteWallpaperSchema = wallpaperStateSchema.extend({
  savedAt: z.number(),
})

export const settingsSchema = z.object({
  schemaVersion: z.literal(1),
  clock: z.object({
    showTime: z.boolean(),
    showDate: z.boolean(),
    showSeconds: z.boolean(),
    showWeekday: z.boolean(),
    hour12: z.boolean(),
    dateFormat: z.enum(['monthDay', 'cn', 'dash', 'slash', 'compact']).optional(),
    showLunar: z.boolean().optional(),
    template: z.enum(['plain', 'card']).optional(),
  }),
  search: z.object({
    openInNewTab: z.boolean(),
    engineId: z.string(),
    showEngineName: z.boolean().optional(),
  }),
  layout: z.object({
    showNavOnHome: z.boolean(),
    showFrequent: z.boolean().optional(),
  }),
  quote: z
    .object({
      showInSearch: z.boolean(),
      api: z.string(),
    })
    .optional(),
  appearance: z.object({
    scheme: z.enum(['auto', 'light', 'dark']),
    accent: z.string(),
    effect: z.enum(['none', 'soft', 'aurora', 'dusk', 'diffuse', 'paper']),
    overlayOpacity: z.number().min(0).max(80),
    blur: z.number().min(0).max(24),
    fit: z.enum(['cover', 'contain']),
    wallpaper: wallpaperStateSchema,
    favorites: z.array(favoriteWallpaperSchema),
  }),
})

export const linkSchema = z.object({
  id: z.string(),
  title: z.string(),
  url: z.string(),
  icon: z.string().optional(),
  description: z.string().optional(),
  order: z.number(),
  visible: z.boolean(),
  visits: z.number().int().nonnegative().optional(),
  lastVisitedAt: z.number().nonnegative().optional(),
})

export const groupSchema = z.object({
  id: z.string(),
  name: z.string(),
  order: z.number(),
  visible: z.boolean(),
  links: z.array(linkSchema),
})

export const categorySchema = z.object({
  id: z.string(),
  name: z.string(),
  order: z.number(),
  visible: z.boolean(),
  groups: z.array(groupSchema),
})

export const siteDataSchema = z.object({
  schemaVersion: z.literal(1),
  categories: z.array(categorySchema),
})

export const searchEngineSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.enum(['搜索', 'AI', '社区', '影音', '购物', '生活', '工具', '图片']),
  urlTemplate: z.string(),
  host: z.string().optional(),
  color: z.string().optional(),
  builtin: z.boolean(),
  enabled: z.boolean(),
  order: z.number(),
})

export const enginesSchema = z.array(searchEngineSchema)

export const bingWallpaperSchema = z.object({
  id: z.string(),
  url: z.string(),
  title: z.string(),
  copyright: z.string(),
  date: z.string(),
})

export const bingWallpapersSchema = z.array(bingWallpaperSchema)

export const backupSchema = z.object({
  app: z.literal('flyleaf'),
  schemaVersion: z.literal(1),
  exportedAt: z.string(),
  settings: settingsSchema,
  sites: siteDataSchema,
  engines: enginesSchema,
})
