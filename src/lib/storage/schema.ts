import { z } from 'zod'
import { isHttpUrl } from '../../../shared/http-url'
import { translateCurrent } from '@/lib/i18n/current'
import { TAB_TITLE_MAX_LENGTH } from '@/types/tab'

const httpUrlSchema = z.string().superRefine((value, ctx) => {
  if (isHttpUrl(value)) return
  ctx.addIssue({
    code: z.ZodIssueCode.custom,
    message: translateCurrent('validation.invalidHttpUrl'),
  })
})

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

const shortcutModifierSchema = z.enum(['ctrl', 'alt', 'shift', 'meta'])

export const shortcutBindingSchema = z.object({
  key: z.string().min(1),
  modifiers: z.array(shortcutModifierSchema).max(4),
})

export const workspaceShortcutSettingsSchema = z.object({
  previous: shortcutBindingSchema.nullable().optional(),
  next: shortcutBindingSchema.nullable().optional(),
  focusSearch: shortcutBindingSchema.nullable().optional(),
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
    showClockFullscreenShortcut: z.boolean().optional(),
  }),
  search: z.object({
    openInNewTab: z.boolean(),
    engineId: z.string(),
    showEngineName: z.boolean().optional(),
  }),
  layout: z.object({
    showNavOnHome: z.boolean(),
    showFrequent: z.boolean().optional(),
    showBoard: z.boolean().optional(),
    showBrand: z.boolean().optional(),
  }),
  shortcuts: workspaceShortcutSettingsSchema.optional(),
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
    cardOpacity: z.number().min(0).max(100).optional(),
    fit: z.enum(['cover', 'contain']),
    wallpaper: wallpaperStateSchema,
    favorites: z.array(favoriteWallpaperSchema),
    favicon: z
      .object({
        mediaId: z.string().regex(/^[a-zA-Z0-9_-]+$/).optional(),
      })
      .optional(),
    tabTitle: z.string().max(TAB_TITLE_MAX_LENGTH).optional(),
  }),
})

export const linkSchema = z.object({
  id: z.string(),
  title: z.string(),
  url: httpUrlSchema,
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
  urlTemplate: httpUrlSchema,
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

export const memoItemSchema = z.object({
  id: z.string(),
  content: z.string(),
  createdAt: z.number(),
  updatedAt: z.number(),
  order: z.number(),
})

export const todoItemSchema = z.object({
  id: z.string(),
  text: z.string(),
  done: z.boolean(),
  createdAt: z.number(),
  completedAt: z.number().optional(),
  order: z.number(),
})

export const boardDataSchema = z.object({
  schemaVersion: z.literal(1),
  memos: z.array(memoItemSchema),
  todos: z.array(todoItemSchema),
})

export const toolLayoutItemSchema = z.object({
  i: z.string(),
  x: z.number(),
  y: z.number(),
  w: z.number(),
  h: z.number(),
  children: z.array(z.string()).optional(),
  activeId: z.string().optional(),
})

export const toolPageSchema = z.object({
  id: z.string().min(1),
  title: z.string().optional(),
  layout: z.array(toolLayoutItemSchema),
  hidden: z.array(z.string()),
})

export const toolCardSchema = z.object({
  type: z.string().min(1),
  name: z.string().optional(),
  v: z.number().optional(),
  data: z.record(z.string(), z.unknown()),
})

export const toolsDataSchema = z.object({
  schemaVersion: z.literal(1),
  pages: z.array(toolPageSchema),
  activePageId: z.string(),
  cards: z.record(z.string(), toolCardSchema),
})

export const backupSchema = z.object({
  app: z.literal('flyleaf'),
  schemaVersion: z.literal(1),
  exportedAt: z.string(),
  settings: settingsSchema,
  sites: siteDataSchema,
  engines: enginesSchema,
  board: boardDataSchema.optional(),
  tools: toolsDataSchema.optional(),
})
