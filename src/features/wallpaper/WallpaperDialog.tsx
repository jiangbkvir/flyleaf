import { useMemo, useRef, useState, type ReactNode } from 'react'
import {
  Clapperboard,
  CloudSun,
  Heart,
  Image as ImageIcon,
  Link2,
  Palette,
  Play,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { SegmentedControl } from '@/components/SegmentedControl'
import {
  DYNAMIC_WALLPAPERS,
  OFFICIAL_WALLPAPERS,
} from '@/config/wallpapers'
import { BACKGROUND_EFFECTS, effectStyle } from '@/config/themes'
import { DEFAULT_SETTINGS } from '@/config/defaults'
import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES } from '@/config/media'
import { useBingWallpapers } from '@/hooks/use-bing-wallpapers'
import { useCustomMedia, type CustomMediaItem } from '@/hooks/use-custom-media'
import { useIsMobile } from '@/hooks/use-media-query'
import { useApp } from '@/store/app-store'
import type { BackgroundEffect, WallpaperFit, WallpaperItem, WallpaperState } from '@/types'
import { parseRemoteWallpaperUrl } from '@/lib/wallpaper-url'
import { cn, formatFileSize, hashString } from '@/lib/utils'

type WallpaperTab =
  | 'official'
  | 'bing'
  | 'dynamic'
  | 'color'
  | 'custom'
  | 'favorites'
  | 'params'

const TABS: Array<{ id: WallpaperTab; label: string; icon: ReactNode }> = [
  { id: 'official', label: '官方壁纸', icon: <ImageIcon className="size-3.5" /> },
  { id: 'bing', label: '必应壁纸', icon: <CloudSun className="size-3.5" /> },
  { id: 'dynamic', label: '动态壁纸', icon: <Clapperboard className="size-3.5" /> },
  { id: 'color', label: '纯色', icon: <Palette className="size-3.5" /> },
  { id: 'custom', label: '自定义壁纸', icon: <Upload className="size-3.5" /> },
  { id: 'favorites', label: '我的收藏', icon: <Heart className="size-3.5" /> },
  { id: 'params', label: '参数设置', icon: <SlidersHorizontal className="size-3.5" /> },
]

function WallpaperTile({
  title,
  subtitle,
  image,
  color,
  video,
  effect,
  blur,
  active,
  favorite,
  onApply,
  onFavorite,
  onRemove,
}: {
  title: string
  subtitle?: string
  image?: string
  color?: string
  video?: boolean
  effect: BackgroundEffect
  blur: number
  active: boolean
  favorite: boolean
  onApply: () => void
  onFavorite: () => void
  onRemove?: () => void
}) {
  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-xl border transition',
        active
          ? 'border-accent ring-2 ring-[color-mix(in_srgb,var(--accent)_35%,transparent)]'
          : 'border-black/5 hover:border-black/20',
      )}
    >
      <button type="button" onClick={onApply} className="block w-full text-left">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#161a1f]">
          {image ? (
            <img
              src={image}
              alt={title}
              className="size-full object-cover transition duration-500 group-hover:scale-[1.04]"
              loading="lazy"
              referrerPolicy="no-referrer"
            />
          ) : color ? (
            <div className="relative size-full overflow-hidden" style={{ backgroundColor: color }}>
              {effect !== 'none' ? (
                <div
                  className="absolute -inset-[18%]"
                  style={{
                    ...effectStyle(effect, color),
                    ...(blur > 0
                      ? { filter: `blur(${blur}px)`, transform: 'scale(1.08)' }
                      : {}),
                    opacity: 0.88,
                  }}
                />
              ) : null}
            </div>
          ) : (
            <div className="flex size-full items-center justify-center bg-tile text-fg-subtle">
              <ImageIcon className="size-6" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent" />
          {video ? (
            <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full border border-white/20 bg-black/35 px-1.5 py-0.5 text-[9px] font-medium text-white backdrop-blur-md">
              <Play className="size-2.5 fill-current" />
              动态
            </span>
          ) : null}
          {active ? (
            <span className="absolute left-2 top-2 rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--accent-fg)]">
              使用中
            </span>
          ) : null}
          <div className="absolute inset-x-0 bottom-0 p-2 text-white">
            <p className="truncate text-[11px] font-medium leading-tight">{title}</p>
            {subtitle ? (
              <p className="truncate text-[9px] text-white/60">{subtitle}</p>
            ) : null}
          </div>
        </div>
      </button>
      <button
        type="button"
        onClick={onFavorite}
        className="absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-full border border-white/10 bg-black/30 text-white opacity-0 backdrop-blur-md transition hover:bg-black/50 group-hover:opacity-100 data-[active=true]:opacity-100"
        data-active={favorite}
        aria-label={favorite ? '取消收藏' : '收藏壁纸'}
      >
        <Heart className={cn('size-3.5', favorite && 'fill-current text-rose-400')} />
      </button>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          className="absolute bottom-2 right-2 flex size-6 items-center justify-center rounded-full border border-white/10 bg-black/40 text-white opacity-0 backdrop-blur-md transition hover:bg-red-500 group-hover:opacity-100"
          aria-label="删除本机壁纸"
        >
          <Trash2 className="size-3" />
        </button>
      ) : null}
    </div>
  )
}

function BingGrid({
  onApply,
  onFavorite,
  isFavorite,
  activeId,
}: {
  onApply: (item: WallpaperItem) => void
  onFavorite: (item: WallpaperItem) => void
  isFavorite: (item: WallpaperItem) => boolean
  activeId: string
}) {
  const { items, status, source, refresh } = useBingWallpapers(true)

  if (status === 'loading') {
    return (
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="aspect-[16/10] animate-pulse rounded-xl border border-black/5 bg-tile"
          />
        ))}
      </div>
    )
  }

  if (status === 'error' || items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--line)] py-16 text-center">
        <CloudSun className="size-7 text-fg-subtle" />
        <p className="mt-2 text-xs text-fg-muted">必应壁纸暂时不可用</p>
        <p className="mt-0.5 text-[10px] text-fg-subtle">可能是网络或接口限制，稍后重试</p>
        <Button variant="secondary" size="sm" className="mt-3" onClick={refresh}>
          <RefreshCw className="size-3.5" />
          重试
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-[10px] text-fg-subtle">
        <span>
          {source === 'remote' ? '实时来自 Bing' : source === 'cache' ? '来自本地缓存' : '来自构建快照'}
        </span>
        <button
          type="button"
          onClick={refresh}
          className="flex items-center gap-1 rounded-full px-2 py-1 transition hover:bg-tile hover:text-fg"
        >
          <RefreshCw className="size-3" />
          刷新
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((item) => {
          const wallpaper: WallpaperItem = {
            key: item.id,
            kind: 'bing',
            id: item.id,
            title: item.title,
            subtitle: item.date,
            url: item.url,
            poster: item.url,
            tag: '必应',
          }
          return (
            <WallpaperTile
              key={item.id}
              title={item.title}
              subtitle={item.date}
              image={item.url}
              effect="soft"
              blur={0}
              active={activeId === item.id}
              favorite={isFavorite(wallpaper)}
              onApply={() => onApply(wallpaper)}
              onFavorite={() => onFavorite(wallpaper)}
            />
          )
        })}
      </div>
      <p className="text-[10px] leading-relaxed text-fg-subtle">
        每日更新 8 张，版权归 Bing 及原作者所有。点击缩略图应用到首页。
      </p>
    </div>
  )
}

export function WallpaperDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { settings, applyWallpaper, toggleFavoriteWallpaper, updateAppearance } = useApp()
  const { appearance } = settings
  const { wallpaper } = appearance
  const [tab, setTab] = useState<WallpaperTab>('official')
  const isMobile = useIsMobile()
  const custom = useCustomMedia(open && tab === 'custom')
  const imageInput = useRef<HTMLInputElement>(null)
  const videoInput = useRef<HTMLInputElement>(null)
  const [remoteUrl, setRemoteUrl] = useState('')

  const isFavorite = (state: WallpaperState) =>
    appearance.favorites.some((item) => item.kind === state.kind && item.id === state.id)

  const isActive = (state: WallpaperState) =>
    wallpaper.kind === state.kind &&
    (state.kind === 'color' ? wallpaper.color === state.color : wallpaper.id === state.id)

  const favoriteCount = appearance.favorites.length
  const customCount = custom.items.length

  const officialTiles = useMemo(
    () =>
      OFFICIAL_WALLPAPERS.map((item) => {
        const state: WallpaperState = {
          kind: 'official',
          id: item.id,
          url: item.url,
          poster: item.poster,
          title: item.title,
        }
        return { item, state }
      }),
    [],
  )

  function applyItem(item: WallpaperItem) {
    const state: WallpaperState =
      item.kind === 'color'
        ? {
            kind: 'color',
            id: item.color ?? item.id,
            color: item.color ?? item.id,
            title: item.title,
          }
        : {
            kind: item.kind,
            id: item.id,
            url: item.url,
            poster: item.poster,
            title: item.title,
          }
    applyWallpaper(state)
    toast.success(`已应用「${item.title}」`)
  }

  function applyCustom(item: CustomMediaItem) {
    const state: WallpaperState = {
      kind: item.isVideo ? 'custom-video' : 'custom-image',
      id: `custom:${item.id}`,
      url: item.url,
      title: item.name,
    }
    applyWallpaper(state)
    toast.success(item.isVideo ? '动态壁纸已应用' : '壁纸已应用')
  }

  function applyRemoteWallpaper() {
    const remote = parseRemoteWallpaperUrl(remoteUrl)
    if (!remote) {
      toast.error('请输入有效的 http(s) 图片或视频直链')
      return
    }
    applyWallpaper({
      kind: remote.isVideo ? 'custom-video' : 'custom-image',
      id: `remote:${hashString(remote.url)}`,
      url: remote.url,
      poster: remote.isVideo ? undefined : remote.url,
      title: remote.title,
    })
    setRemoteUrl('')
    toast.success(remote.isVideo ? '已应用远程视频壁纸' : '已应用远程图片壁纸')
  }

  const currentThumb =
    wallpaper.kind === 'color'
      ? null
      : wallpaper.poster || (wallpaper.kind === 'custom-video' ? null : wallpaper.url)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl p-0" layer={90} aria-describedby="wallpaper-desc">
        <div className="flex h-[min(86svh,780px)] flex-col">
          <DialogHeader className="border-b border-[var(--line)] px-5 py-4 md:px-6">
            <DialogTitle className="text-lg">壁纸库</DialogTitle>
            <DialogDescription id="wallpaper-desc" className="text-[11px]">
              官方自制、必应每日、动态、纯色壁纸与本机媒体，点击即应用。
            </DialogDescription>
            <div className="mt-2 flex items-center gap-2.5 rounded-xl border border-[var(--line)] bg-tile px-2 py-1.5">
              <div className="relative h-9 w-14 shrink-0 overflow-hidden rounded-lg bg-black/20">
                {currentThumb ? (
                  <img src={currentThumb} alt="" className="size-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <div
                    className="size-full"
                    style={{ backgroundColor: wallpaper.color || appearance.accent }}
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] font-medium text-fg">
                  {wallpaper.title || '当前壁纸'}
                </p>
                <p className="text-[9px] uppercase tracking-wide text-fg-subtle">
                  {wallpaper.kind}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleFavoriteWallpaper(wallpaper)}
                className="flex size-8 items-center justify-center rounded-full text-fg-subtle transition hover:bg-tile hover:text-fg"
                aria-label="收藏当前壁纸"
              >
                <Heart
                  className={cn(
                    'size-4',
                    isFavorite(wallpaper) && 'fill-current text-rose-400',
                  )}
                />
              </button>
            </div>
          </DialogHeader>

          {isMobile ? (
            <div className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto border-b border-[var(--line)] px-3 py-2">
              {TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={cn(
                    'flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] transition',
                    tab === item.id
                      ? 'bg-[var(--panel)] font-medium text-fg shadow-sm'
                      : 'text-fg-muted',
                  )}
                >
                  {item.icon}
                  {item.label}
                  {item.id === 'favorites' && favoriteCount > 0 ? (
                    <span className="text-[9px] text-fg-subtle">{favoriteCount}</span>
                  ) : null}
                </button>
              ))}
            </div>
          ) : null}

          <div className="grid min-h-0 flex-1 md:grid-cols-[172px_minmax(0,1fr)]">
            {!isMobile ? (
              <nav className="space-y-0.5 border-r border-[var(--line)] p-3">
                {TABS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[12px] transition',
                      tab === item.id
                        ? 'bg-[color-mix(in_srgb,var(--accent)_13%,transparent)] font-medium text-fg'
                        : 'text-fg-muted hover:bg-tile hover:text-fg',
                    )}
                  >
                    {item.icon}
                    <span className="flex-1">{item.label}</span>
                    {item.id === 'favorites' && favoriteCount > 0 ? (
                      <span className="rounded-full bg-tile px-1.5 text-[9px] text-fg-subtle">
                        {favoriteCount}
                      </span>
                    ) : null}
                    {item.id === 'custom' && customCount > 0 ? (
                      <span className="rounded-full bg-tile px-1.5 text-[9px] text-fg-subtle">
                        {customCount}
                      </span>
                    ) : null}
                  </button>
                ))}
                <div className="px-3 pt-3 text-[9px] leading-relaxed text-fg-subtle">
                  快捷键：点击右上角心形收藏，收藏项可在「我的收藏」中重新应用。
                </div>
              </nav>
            ) : null}

            <div
              key={tab}
              className="animate-tab-panel-in min-h-0 overflow-y-auto p-4 md:p-5"
            >
              {tab === 'official' ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                    {officialTiles.map(({ item, state }) => (
                      <WallpaperTile
                        key={item.key}
                        title={item.title}
                        subtitle={item.tag}
                        image={item.url}
                        effect={appearance.effect}
                        blur={appearance.blur}
                        active={isActive(state)}
                        favorite={isFavorite(state)}
                        onApply={() => applyItem(item)}
                        onFavorite={() => toggleFavoriteWallpaper(state)}
                      />
                    ))}
                  </div>
                  <p className="text-[10px] text-fg-subtle">
                    官方壁纸为扉页自制矢量素材，可自由用于个人首页。
                  </p>
                </div>
              ) : null}

              {tab === 'bing' ? (
                <BingGrid
                  activeId={wallpaper.id}
                  isFavorite={isFavorite}
                  onFavorite={(item) => {
                    const state: WallpaperState = {
                      kind: 'bing',
                      id: item.id,
                      url: item.url,
                      poster: item.poster,
                      title: item.title,
                    }
                    toggleFavoriteWallpaper(state)
                  }}
                  onApply={(item) => {
                    const state: WallpaperState = {
                      kind: 'bing',
                      id: item.id,
                      url: item.url,
                      poster: item.poster,
                      title: item.title,
                    }
                    applyWallpaper(state)
                    toast.success('必应壁纸已应用')
                  }}
                />
              ) : null}

              {tab === 'dynamic' ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-medium text-fg">全部动态壁纸</span>
                    <span className="text-[10px] text-fg-subtle">
                      {DYNAMIC_WALLPAPERS.length} 段
                    </span>
                    <span className="h-px flex-1 bg-[var(--line)]" />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                    {DYNAMIC_WALLPAPERS.map((item) => {
                      const state: WallpaperState = {
                        kind: 'dynamic',
                        id: item.id,
                        url: item.url,
                        poster: item.poster,
                        title: item.title,
                      }
                      return (
                        <WallpaperTile
                          key={item.key}
                          title={item.title}
                          subtitle={item.subtitle}
                          image={item.poster}
                          video
                          effect={appearance.effect}
                          blur={appearance.blur}
                          active={isActive(state)}
                          favorite={isFavorite(state)}
                          onApply={() => applyItem(item)}
                          onFavorite={() => toggleFavoriteWallpaper(state)}
                        />
                      )
                    })}
                  </div>
                  <p className="text-[10px] leading-relaxed text-fg-subtle">
                    动态壁纸为站点内置素材，文件约 0.3–15MB，静音循环播放；加载失败会自动降级为封面。
                  </p>
                </div>
              ) : null}

              {tab === 'color' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {[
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
                    ].map(([color, name]) => {
                      const active =
                        wallpaper.kind === 'color' &&
                        wallpaper.color?.toLowerCase() === color.toLowerCase()
                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() =>
                            applyWallpaper({
                              kind: 'color',
                              id: color,
                              color,
                              title: name,
                            })
                          }
                          className={cn(
                            'group overflow-hidden rounded-2xl border p-1 transition',
                            active
                              ? 'border-accent ring-2 ring-[color-mix(in_srgb,var(--accent)_30%,transparent)]'
                              : 'border-black/5 hover:border-black/20',
                          )}
                        >
                          <span
                            className="relative block aspect-square w-full overflow-hidden rounded-xl"
                            style={{ backgroundColor: color }}
                          />
                          <span className="mt-1 flex items-center justify-between px-1 pb-1">
                            <span className="text-[10px] font-medium text-fg">{name}</span>
                            <span className="font-mono text-[8px] uppercase text-fg-subtle">
                              {color}
                            </span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  <div>
                    <p className="mb-2 text-[11px] font-medium text-fg">纯色壁纸的模糊光晕</p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                      {BACKGROUND_EFFECTS.map((effect) => (
                        <button
                          key={effect.id}
                          type="button"
                          onClick={() =>
                            updateAppearance({ effect: effect.id as BackgroundEffect })
                          }
                          className={cn(
                            'rounded-xl border p-1 text-left transition',
                            appearance.effect === effect.id
                              ? 'border-accent/60 bg-tile'
                              : 'border-transparent hover:bg-tile',
                          )}
                        >
                          <span
                            className="block h-9 w-full rounded-lg border border-black/5"
                            style={{
                              backgroundColor: wallpaper.color || appearance.accent,
                              backgroundImage:
                                effect.id === 'none'
                                  ? undefined
                                  : effectStyle(effect.id as BackgroundEffect, wallpaper.color || appearance.accent).backgroundImage,
                              filter:
                                effect.id === 'none'
                                  ? undefined
                                  : `blur(${Math.max(appearance.blur, 6) / 5}px)`,
                            }}
                          />
                          <span className="mt-1 block px-0.5 pb-0.5 text-[10px] text-fg">
                            {effect.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="text-[10px] text-fg-subtle">
                    这里只调整当前纯色壁纸的呈现效果。
                  </p>
                </div>
              ) : null}

              {tab === 'custom' ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => imageInput.current?.click()}>
                      <ImageIcon className="size-3.5" />
                      上传图片
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => videoInput.current?.click()}>
                      <Clapperboard className="size-3.5" />
                      上传视频
                    </Button>
                    <input
                      ref={imageInput}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0]
                        if (file) void custom.upload(file)
                        event.target.value = ''
                      }}
                    />
                    <input
                      ref={videoInput}
                      type="file"
                      accept="video/mp4,video/webm"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0]
                        if (file) void custom.upload(file)
                        event.target.value = ''
                      }}
                    />
                  </div>
                  <form
                    className="rounded-xl border border-[var(--line)] bg-tile/60 p-3"
                    onSubmit={(event) => {
                      event.preventDefault()
                      applyRemoteWallpaper()
                    }}
                  >
                    <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-fg">
                      <Link2 className="size-3.5 text-fg-muted" />
                      使用图片 / 视频直链
                    </div>
                    <div className="flex gap-2">
                      <Input
                        value={remoteUrl}
                        onChange={(event) => setRemoteUrl(event.target.value)}
                        placeholder="https://example.com/wallpaper.jpg"
                        className="h-9 min-w-0 flex-1 text-xs"
                        inputMode="url"
                        aria-label="壁纸直链"
                      />
                      <Button type="submit" size="sm" className="shrink-0" disabled={!remoteUrl.trim()}>
                        使用
                      </Button>
                    </div>
                    <p className="mt-2 text-[10px] leading-relaxed text-fg-subtle">
                      支持 http(s) 图片直链与 MP4 / WebM 视频直链；远程链接不占用 R2 空间。
                    </p>
                  </form>
                  <p className="text-[10px] leading-relaxed text-fg-subtle">
                    本机上传：图片 ≤ {formatFileSize(MAX_IMAGE_BYTES)}，视频 ≤{' '}
                    {formatFileSize(MAX_VIDEO_BYTES)}（MP4 / WebM）。文件只保存在本机
                    IndexedDB，不进入 JSON 备份；登录后仅当前使用的媒体会同步到 R2。
                  </p>
                  {custom.items.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--line)] py-14 text-center">
                      <Upload className="size-6 text-fg-subtle" />
                      <p className="mt-2 text-xs text-fg-muted">还没有本机壁纸</p>
                      <p className="mt-0.5 text-[10px] text-fg-subtle">上传一张图片或一段短视频开始</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                      {custom.items.map((item) => (
                        <WallpaperTile
                          key={item.id}
                          title={item.name}
                          subtitle={item.isVideo ? '本机视频' : '本机图片'}
                          image={item.isVideo ? undefined : item.url}
                          color={item.isVideo ? undefined : undefined}
                          video={item.isVideo}
                          effect={appearance.effect}
                          blur={appearance.blur}
                          active={wallpaper.id === `custom:${item.id}`}
                          favorite={isFavorite({
                            kind: item.isVideo ? 'custom-video' : 'custom-image',
                            id: `custom:${item.id}`,
                          })}
                          onApply={() => applyCustom(item)}
                          onFavorite={() =>
                            toggleFavoriteWallpaper({
                              kind: item.isVideo ? 'custom-video' : 'custom-image',
                              id: `custom:${item.id}`,
                              url: item.url,
                              title: item.name,
                            })
                          }
                          onRemove={() => {
                            if (wallpaper.id === `custom:${item.id}`) {
                              applyWallpaper(DEFAULT_SETTINGS.appearance.wallpaper)
                            }
                            void custom.remove(item.id)
                          }}
                        />
                      ))}
                    </div>
                  )}
                  {custom.items.some((item) => item.isVideo) ? (
                    <p className="flex items-center gap-1 text-[10px] text-fg-subtle">
                      <Play className="size-3" />
                      视频壁纸自动静音循环；浏览器禁止自动播放时会显示最后一帧或黑屏，可手动点击页面后恢复。
                    </p>
                  ) : null}
                </div>
              ) : null}

              {tab === 'favorites' ? (
                <div className="space-y-3">
                  {appearance.favorites.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--line)] py-16 text-center">
                      <Heart className="size-6 text-fg-subtle" />
                      <p className="mt-2 text-xs text-fg-muted">还没有收藏壁纸</p>
                      <p className="mt-0.5 text-[10px] text-fg-subtle">在其他分类点击心形图标即可收藏</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                      {appearance.favorites.map((favorite) => (
                        <WallpaperTile
                          key={`${favorite.kind}:${favorite.id}`}
                          title={favorite.title || favorite.id}
                          subtitle={favorite.kind}
                          image={favorite.poster || favorite.url}
                          color={favorite.kind === 'color' ? favorite.color : undefined}
                          video={favorite.kind === 'dynamic' || favorite.kind === 'custom-video'}
                          effect={appearance.effect}
                          blur={appearance.blur}
                          active={isActive(favorite)}
                          favorite
                          onApply={() => {
                            applyWallpaper(favorite)
                            toast.success('收藏壁纸已应用')
                          }}
                          onFavorite={() => toggleFavoriteWallpaper(favorite)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ) : null}

              {tab === 'params' ? (
                <div className="max-w-lg space-y-5">
                  {wallpaper.kind === 'color' ? null : (
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] text-fg-muted">
                      <span>遮罩浓度</span>
                      <span className="tabular">{appearance.overlayOpacity}%</span>
                    </div>
                    <Slider
                      value={[appearance.overlayOpacity]}
                      min={0}
                      max={80}
                      step={1}
                      onValueChange={([value]) => updateAppearance({ overlayOpacity: value })}
                    />
                  </div>
                  )}
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] text-fg-muted">
                      <span>背景模糊</span>
                      <span className="tabular">{appearance.blur}px</span>
                    </div>
                    <Slider
                      value={[appearance.blur]}
                      min={0}
                      max={24}
                      step={1}
                      onValueChange={([value]) => updateAppearance({ blur: value })}
                    />
                  </div>
                  {wallpaper.kind === 'color' ? null : (
                  <div>
                    <p className="mb-1.5 text-[11px] text-fg-muted">填充方式</p>
                    <SegmentedControl<WallpaperFit>
                      value={appearance.fit}
                      onChange={(value) => updateAppearance({ fit: value })}
                      options={[
                        { value: 'cover', label: '铺满裁切' },
                        { value: 'contain', label: '完整显示' },
                      ]}
                    />
                  </div>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
