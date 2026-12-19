import { Image } from 'lucide-react'
import { useApp } from '@/store/app-store'

export function WallpaperPreview() {
  const { settings } = useApp()
  const { appearance } = settings
  const { wallpaper } = appearance
  const isColor = wallpaper.kind === 'color'
  const previewUrl = wallpaper.poster || wallpaper.url
  const color = wallpaper.color || appearance.accent

  return (
    <div className="relative aspect-[16/8] w-full overflow-hidden rounded-xl bg-[#101419]">
      {isColor ? (
        <>
          <div className="absolute inset-0" style={{ backgroundColor: color }} />
          {appearance.effect !== 'none' ? (
            <div
              className="absolute -inset-[12%]"
              style={{
                backgroundImage: `var(--effect-${appearance.effect}-preview)`,
                filter: `blur(${Math.max(appearance.blur, 8)}px)`,
                opacity: 0.88,
              }}
            />
          ) : null}
        </>
      ) : previewUrl ? (
        <img
          src={previewUrl}
          alt=""
          className="absolute inset-0 size-full object-cover"
          referrerPolicy="no-referrer"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 text-white/40">
          <Image className="size-8" />
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4 text-white">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/60">当前壁纸</p>
          <p className="mt-0.5 text-sm font-medium">{wallpaper.title || '自定义背景'}</p>
        </div>
        <span className="rounded-full border border-white/20 bg-black/25 px-2.5 py-1 text-[10px] backdrop-blur-md">
          {wallpaper.kind === 'dynamic'
            ? '动态'
            : wallpaper.kind === 'color'
              ? '纯色'
              : wallpaper.kind === 'bing'
                ? '必应'
                : wallpaper.kind.startsWith('custom')
                  ? '本机'
                  : '官方'}
        </span>
      </div>
    </div>
  )
}
