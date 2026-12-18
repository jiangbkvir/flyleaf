import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from '@/store/app-store'
import { BACKGROUND_EFFECTS, effectStyle } from '@/config/themes'
import { resolveWallpaperUrl, releaseWallpaperUrl } from '@/lib/storage/media-store'
import {
  releaseDynamicWallpaperUrl,
  resolveDynamicWallpaperUrl,
} from '@/lib/storage/dynamic-wallpaper-cache'
import { IS_EXTENSION_BUILD, publicAsset } from '@/lib/platform/runtime'
import type { SchemeMode } from '@/types'

function hexToRgb(hex: string) {
  const normalized = hex.replace('#', '')
  const value =
    normalized.length === 3
      ? normalized
          .split('')
          .map((char) => char + char)
          .join('')
      : normalized
  const parsed = Number.parseInt(value, 16)
  if (Number.isNaN(parsed)) return { r: 93, g: 179, b: 31 }
  return { r: (parsed >> 16) & 255, g: (parsed >> 8) & 255, b: parsed & 255 }
}

function luminance(hex: string) {
  const { r, g, b } = hexToRgb(hex)
  const values = [r, g, b].map((channel) => {
    const v = channel / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * values[0] + 0.7152 * values[1] + 0.0722 * values[2]
}

function resolveScheme(mode: SchemeMode, systemDark: boolean) {
  if (mode !== 'auto') return mode
  return systemDark ? 'dark' : 'light'
}

export function BackgroundLayer({
  mediaAccountId,
}: {
  mediaAccountId?: string
} = {}) {
  const { settings } = useApp()
  const { appearance } = settings
  const { wallpaper } = appearance
  const [customUrl, setCustomUrl] = useState<string | null>(null)
  const [dynamicUrl, setDynamicUrl] = useState<string | null>(null)
  const [mediaFailed, setMediaFailed] = useState(false)
  const [systemDark, setSystemDark] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches,
  )
  const videoRef = useRef<HTMLVideoElement>(null)
  const reduceMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )

  const isCustom = wallpaper.kind === 'custom-image' || wallpaper.kind === 'custom-video'
  const isVideo = wallpaper.kind === 'dynamic' || wallpaper.kind === 'custom-video'
  const isColor = wallpaper.kind === 'color'
  const color = wallpaper.color || appearance.accent
  const mediaUrl = isCustom
    ? customUrl
    : wallpaper.kind === 'dynamic' && IS_EXTENSION_BUILD
      ? dynamicUrl ?? wallpaper.poster ?? null
      : wallpaper.url
  const videoReady = !IS_EXTENSION_BUILD || wallpaper.kind !== 'dynamic' || Boolean(dynamicUrl)
  const scheme = resolveScheme(appearance.scheme, systemDark)

  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches)
    setSystemDark(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    let cancelled = false
    setMediaFailed(false)
    if (!isCustom) {
      setCustomUrl(null)
      return
    }
    resolveWallpaperUrl(wallpaper, mediaAccountId)
      .then((url) => {
        if (!cancelled) setCustomUrl(url)
      })
      .catch(() => {
        if (!cancelled) setCustomUrl(null)
      })
    return () => {
      cancelled = true
    }
  }, [isCustom, mediaAccountId, wallpaper])

  useEffect(() => {
    const sourceUrl = wallpaper.url ? publicAsset(wallpaper.url) : null
    if (!IS_EXTENSION_BUILD || wallpaper.kind !== 'dynamic' || !sourceUrl) {
      setDynamicUrl(null)
      return
    }
    let cancelled = false
    let acquired = false
    resolveDynamicWallpaperUrl(sourceUrl)
      .then((url) => {
        acquired = true
        if (cancelled) {
          releaseDynamicWallpaperUrl(sourceUrl)
        } else {
          setDynamicUrl(url)
        }
      })
      .catch(() => {
        if (!cancelled) setDynamicUrl(null)
      })
    return () => {
      cancelled = true
      if (acquired) releaseDynamicWallpaperUrl(sourceUrl)
    }
  }, [wallpaper.kind, wallpaper.url])

  useEffect(() => {
    return () => {
      if (wallpaper.kind === 'custom-image' || wallpaper.kind === 'custom-video') {
        releaseWallpaperUrl(wallpaper.id, mediaAccountId)
      }
    }
  }, [mediaAccountId, wallpaper.id, wallpaper.kind])

  useEffect(() => {
    const root = document.documentElement
    root.dataset.scheme = scheme
    root.style.setProperty('--accent', appearance.accent)
    root.style.setProperty('--accent-fg', luminance(appearance.accent) > 0.62 ? '#15181c' : '#ffffff')
    root.style.setProperty('--card-opacity', String(appearance.cardOpacity ?? 100))
    const previewColor = color
    for (const effect of BACKGROUND_EFFECTS) {
      if (effect.id !== 'none' && effect.id) {
        root.style.setProperty(
          `--effect-${effect.id}-preview`,
          effectStyle(effect.id, previewColor).backgroundImage ?? '',
        )
      }
    }
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute('content', scheme === 'dark' ? '#0b0d10' : '#ece9e1')
  }, [scheme, appearance.accent, appearance.cardOpacity, color])

  useEffect(() => {
    setMediaFailed(false)
    const video = videoRef.current
    if (!video || !isVideo) return
    let cancelled = false
    const syncPlayback = () => {
      if (document.visibilityState === 'hidden' || reduceMotion) {
        video.pause()
        return
      }
      const play = video.play()
      if (play && typeof play.catch === 'function') {
        play.catch(() => {
          if (!cancelled && document.visibilityState !== 'hidden') setMediaFailed(true)
        })
      }
    }
    syncPlayback()
    document.addEventListener('visibilitychange', syncPlayback)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', syncPlayback)
      video.pause()
    }
  }, [isVideo, mediaUrl, reduceMotion])

  const mediaBlurStyle = appearance.blur > 0 ? { filter: `blur(${appearance.blur}px)` } : undefined
  const colorBlur =
    isColor && appearance.blur > 0
      ? {
          filter: `blur(${appearance.blur}px)`,
          transform: `scale(${1 + Math.min(appearance.blur / 22, 0.1)})`,
        }
      : undefined

  return (
    <div
      data-testid="background-layer"
      className="pointer-events-none fixed inset-y-0 left-0 -z-10 w-screen overflow-hidden bg-[#0b0d10]"
    >
      {isColor ? <div className="absolute inset-0" style={{ backgroundColor: color }} /> : null}

      {isColor && appearance.effect !== 'none' ? (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            key={`${wallpaper.id}:${appearance.effect}:${appearance.blur}`}
            className="color-wallpaper-effect absolute -inset-[18%]"
            style={{
              ...effectStyle(appearance.effect, color),
              ...colorBlur,
              opacity: 0.88,
            }}
          />
        </div>
      ) : null}

      {!isColor && mediaUrl && !mediaFailed ? (
        isVideo && videoReady && !reduceMotion ? (
          <video
            ref={videoRef}
            key={mediaUrl}
            className="wallpaper-media absolute inset-0 size-full"
            style={{
              objectFit: appearance.fit,
              ...mediaBlurStyle,
              transform: appearance.blur > 0 ? 'scale(1.04)' : undefined,
            }}
            src={mediaUrl}
            poster={wallpaper.poster}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            onError={() => setMediaFailed(true)}
          />
        ) : (
          <img
            key={mediaUrl}
            src={wallpaper.poster && isVideo ? wallpaper.poster : mediaUrl}
            alt=""
            className="wallpaper-media absolute inset-0 size-full"
            style={{
              objectFit: appearance.fit,
              ...mediaBlurStyle,
              transform: appearance.blur > 0 ? 'scale(1.04)' : undefined,
            }}
            referrerPolicy="no-referrer"
            onError={() => setMediaFailed(true)}
          />
        )
      ) : null}

      {!isColor && (!mediaUrl || mediaFailed) ? (
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: appearance.accent,
            backgroundImage:
              'radial-gradient(70% 55% at 20% 12%, rgba(255,255,255,.22), transparent 70%), radial-gradient(80% 60% at 85% 90%, rgba(0,0,0,.22), transparent 72%)',
          }}
        />
      ) : null}

      {!isColor ? (
        <>
          <div
            className="absolute inset-0 transition-opacity duration-500"
            style={{ backgroundColor: `rgba(6, 8, 11, ${appearance.overlayOpacity / 100})` }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/45" />
        </>
      ) : null}

      <div
        className="grain-drift absolute inset-0 opacity-[0.16] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.35'/%3E%3C/svg%3E\")",
        }}
      />
    </div>
  )
}
