import { useRef, useState } from 'react'
import {
  Clapperboard,
  Image as ImageIcon,
  Link2,
  Play,
  Upload,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES } from '@/config/media'
import type { useCustomMedia, CustomMediaItem } from '../hooks/use-custom-media'
import type {
  AppearanceSettings,
  WallpaperState,
} from '@/types'
import { useI18n } from '@/lib/i18n'
import { parseRemoteWallpaperUrl } from '@/lib/model/wallpaper/wallpaper-url'
import { formatFileSize, hashString } from '@/lib/utils'
import { typedWallpaperKey } from '../model/wallpaper-display'
import { WallpaperTile } from './WallpaperTile'

interface CustomGridProps {
  custom: ReturnType<typeof useCustomMedia>
  appearance: AppearanceSettings
  wallpaper: WallpaperState
  isFavorite: (state: WallpaperState) => boolean
  onApplyState: (state: WallpaperState, message: string) => void
  onApplyCustom: (item: CustomMediaItem) => void
  onToggleFavorite: (state: WallpaperState) => void
  onRemoveCustom: (item: CustomMediaItem) => void
}

export function CustomGrid({
  custom,
  appearance,
  wallpaper,
  isFavorite,
  onApplyState,
  onApplyCustom,
  onToggleFavorite,
  onRemoveCustom,
}: CustomGridProps) {
  const { t } = useI18n()
  const imageInput = useRef<HTMLInputElement>(null)
  const videoInput = useRef<HTMLInputElement>(null)
  const [remoteUrl, setRemoteUrl] = useState('')

  function applyRemoteWallpaper() {
    const remote = parseRemoteWallpaperUrl(remoteUrl)
    if (!remote) {
      toast.error(t(typedWallpaperKey('wallpaper.custom.invalidUrl')))
      return
    }
    onApplyState(
      {
        kind: remote.isVideo ? 'custom-video' : 'custom-image',
        id: `remote:${hashString(remote.url)}`,
        url: remote.url,
        poster: remote.isVideo ? undefined : remote.url,
        title: remote.title,
      },
      remote.isVideo
        ? t(typedWallpaperKey('wallpaper.custom.appliedRemoteVideo'))
        : t(typedWallpaperKey('wallpaper.custom.appliedRemoteImage')),
    )
    setRemoteUrl('')
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => imageInput.current?.click()}>
          <ImageIcon className="size-3.5" />
          {t(typedWallpaperKey('wallpaper.custom.uploadImage'))}
        </Button>
        <Button size="sm" variant="secondary" onClick={() => videoInput.current?.click()}>
          <Clapperboard className="size-3.5" />
          {t(typedWallpaperKey('wallpaper.custom.uploadVideo'))}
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
          {t(typedWallpaperKey('wallpaper.custom.remoteTitle'))}
        </div>
        <div className="flex gap-2">
          <Input
            value={remoteUrl}
            onChange={(event) => setRemoteUrl(event.target.value)}
            placeholder="https://example.com/wallpaper.jpg"
            className="h-9 min-w-0 flex-1 text-xs"
            inputMode="url"
            aria-label={t(typedWallpaperKey('wallpaper.custom.remoteUrlLabel'))}
          />
          <Button type="submit" size="sm" className="shrink-0" disabled={!remoteUrl.trim()}>
            {t(typedWallpaperKey('common.apply'))}
          </Button>
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-fg-subtle">
          {t(typedWallpaperKey('wallpaper.custom.remoteDescription'))}
        </p>
      </form>
      <p className="text-[10px] leading-relaxed text-fg-subtle">
        {t(typedWallpaperKey('wallpaper.custom.localDescription'), {
          image: formatFileSize(MAX_IMAGE_BYTES),
          video: formatFileSize(MAX_VIDEO_BYTES),
        })}
      </p>
      {custom.items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--line)] py-14 text-center">
          <Upload className="size-6 text-fg-subtle" />
          <p className="mt-2 text-xs text-fg-muted">
            {t(typedWallpaperKey('wallpaper.custom.emptyTitle'))}
          </p>
          <p className="mt-0.5 text-[10px] text-fg-subtle">
            {t(typedWallpaperKey('wallpaper.custom.emptyDescription'))}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          {custom.items.map((item) => (
            <WallpaperTile
              key={item.id}
              title={item.name}
              subtitle={t(
                typedWallpaperKey(
                  item.isVideo
                    ? 'wallpaper.custom.localVideo'
                    : 'wallpaper.custom.localImage',
                ),
              )}
              image={item.isVideo ? undefined : item.url}
              video={item.isVideo}
              effect={appearance.effect}
              blur={appearance.blur}
              active={wallpaper.id === `custom:${item.id}`}
              favorite={isFavorite({
                kind: item.isVideo ? 'custom-video' : 'custom-image',
                id: `custom:${item.id}`,
              })}
              onApply={() => onApplyCustom(item)}
              onFavorite={() =>
                onToggleFavorite({
                  kind: item.isVideo ? 'custom-video' : 'custom-image',
                  id: `custom:${item.id}`,
                  url: item.url,
                  title: item.name,
                })
              }
              onRemove={() => onRemoveCustom(item)}
            />
          ))}
        </div>
      )}
      {custom.items.some((item) => item.isVideo) ? (
        <p className="flex items-center gap-1 text-[10px] text-fg-subtle">
          <Play className="size-3" />
          {t(typedWallpaperKey('wallpaper.custom.videoHint'))}
        </p>
      ) : null}
    </div>
  )
}
