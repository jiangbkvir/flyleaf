import { Heart, Image as ImageIcon, Play, Trash2 } from 'lucide-react'
import type { BackgroundEffect } from '@/types'
import { effectStyle } from '@/config/themes'
import { useI18n } from '@/lib/i18n'
import { useInViewOnce } from '@/lib/ui/use-in-view-once'
import { cn } from '@/lib/utils'
import { typedWallpaperKey } from '../model/wallpaper-display'

export function WallpaperTile({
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
  const { t } = useI18n()
  const { ref, inView } = useInViewOnce<HTMLDivElement>('120px 0px')
  return (
    <div
      ref={ref}
      className={cn(
        'group relative overflow-hidden rounded-xl border transition',
        active
          ? 'border-accent ring-2 ring-[color-mix(in_srgb,var(--accent)_35%,transparent)]'
          : 'border-black/5 hover:border-black/20',
      )}
    >
      <button type="button" onClick={onApply} className="block w-full text-left">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#161a1f]">
          {image && inView ? (
            <img
              src={image}
              alt={title}
              className="size-full object-cover transition duration-500 group-hover:scale-[1.04]"
              loading="lazy"
              decoding="async"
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
              {t(typedWallpaperKey('wallpaper.badges.video'))}
            </span>
          ) : null}
          {active ? (
            <span className="absolute left-2 top-2 rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--accent-fg)]">
              {t(typedWallpaperKey('wallpaper.badges.active'))}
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
        aria-label={t(
          typedWallpaperKey(
            favorite ? 'wallpaper.badges.unfavorite' : 'wallpaper.badges.favorite',
          ),
        )}
      >
        <Heart className={cn('size-3.5', favorite && 'fill-current text-rose-400')} />
      </button>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          className="absolute bottom-2 right-2 flex size-6 items-center justify-center rounded-full border border-white/10 bg-black/40 text-white opacity-0 backdrop-blur-md transition hover:bg-red-500 group-hover:opacity-100"
          aria-label={t(typedWallpaperKey('wallpaper.badges.deleteLocal'))}
        >
          <Trash2 className="size-3" />
        </button>
      ) : null}
    </div>
  )
}
