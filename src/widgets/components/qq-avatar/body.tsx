import { useState } from 'react'
import { AlertCircle, Check, Copy, ExternalLink, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { useWidgetI18n } from '@/lib/i18n'
import {
  isValidQq,
  normalizeQq,
  qqAvatarFallbackUrl,
  qqAvatarUrl,
} from '@/lib/model/widgets/qq-avatar'
import { useCardViewport } from '@/widgets/kit/viewport'
import { useWidgetCard } from '@/widgets/kit/card-context'
import zhCNMessages from './i18n/zh-CN'

const QQ_AVATAR_DEFAULTS: { qq: string } = { qq: '' }

export default function QqAvatarBody() {
  const { t } = useWidgetI18n<typeof zhCNMessages>('qq-avatar')
  const { width, height } = useCardViewport()
  const { data, update } = useWidgetCard(QQ_AVATAR_DEFAULTS)
  const qq = typeof data.qq === 'string' ? data.qq : ''
  const [resolvedQq, setResolvedQq] = useState(() =>
    isValidQq(qq) ? normalizeQq(qq) : '',
  )
  const [hint, setHint] = useState('')
  const [usingFallback, setUsingFallback] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)
  const [copied, setCopied] = useState(false)

  const tiny = height > 0 && height < 160
  const narrow = width > 0 && width < 280
  const avatarSize = tiny ? 'size-10' : narrow ? 'size-14' : 'size-16'
  const primaryUrl = resolvedQq ? qqAvatarUrl(resolvedQq) : ''
  const displayUrl = resolvedQq
    ? usingFallback
      ? qqAvatarFallbackUrl(resolvedQq)
      : primaryUrl
    : ''

  function resetImageState() {
    setUsingFallback(false)
    setImageFailed(false)
  }

  function handleInput(value: string) {
    const next = normalizeQq(value)
    update({ qq: next })
    setHint('')
    if (!next || next !== resolvedQq) {
      setResolvedQq('')
      resetImageState()
    }
  }

  function resolve() {
    const next = normalizeQq(qq)
    update({ qq: next })
    if (!isValidQq(next)) {
      setResolvedQq('')
      setHint(t('states.invalid'))
      resetImageState()
      return
    }
    setHint('')
    setCopied(false)
    resetImageState()
    setResolvedQq(next)
  }

  function handleImageError() {
    if (!usingFallback) {
      setUsingFallback(true)
      return
    }
    setImageFailed(true)
  }

  function copyLink() {
    if (!displayUrl) return
    void navigator.clipboard
      ?.writeText(displayUrl)
      .then(() => {
        setCopied(true)
        toast.success(t('states.copied'))
        window.setTimeout(() => setCopied(false), 1200)
      })
      .catch(() => toast.error(t('states.copyFailed')))
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex shrink-0 items-center gap-1.5">
        <Input
          value={qq}
          onChange={(event) => handleInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return
            event.preventDefault()
            resolve()
          }}
          inputMode="numeric"
          autoComplete="off"
          spellCheck={false}
          maxLength={12}
          aria-label={t('fields.qq')}
          aria-invalid={Boolean(hint)}
          placeholder={t('fields.placeholder')}
          className={cn(
            'min-w-0 flex-1 px-2.5 text-[12px] tabular-nums',
            tiny ? 'h-7' : 'h-8',
            hint && 'border-red-400/60 focus:border-red-400/60 focus:ring-red-400/15',
          )}
        />
        <Button
          size="sm"
          onClick={resolve}
          disabled={!qq}
          className={cn('shrink-0 px-3', tiny ? 'h-7' : 'h-8')}
        >
          {t('actions.resolve')}
        </Button>
      </div>

      <div
        className={cn(
          'relative flex min-h-0 flex-1 items-center overflow-hidden rounded-xl bg-tile/40',
          tiny ? 'gap-2 px-2' : 'gap-3 px-3',
        )}
      >
        {resolvedQq && !imageFailed ? (
          <>
            <img
              src={displayUrl}
              alt={t('labels.avatar', { qq: resolvedQq })}
              onError={handleImageError}
              className={cn(
                'shrink-0 rounded-full bg-field object-cover ring-1 ring-[var(--line)]',
                avatarSize,
              )}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-medium text-fg">
                {t('labels.account', { qq: resolvedQq })}
              </p>
              {tiny ? null : (
                <p className="truncate text-[10px] text-fg-subtle">
                  {t('labels.highResolution')}
                  {usingFallback ? ` · ${t('labels.fallback')}` : ''}
                </p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={copyLink}
                aria-label={t('actions.copy')}
              >
                {copied ? (
                  <Check className="size-3.5 text-accent" />
                ) : (
                  <Copy className="size-3.5" />
                )}
              </Button>
              <Button asChild variant="ghost" size="icon-sm">
                <a
                  href={displayUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={t('actions.open')}
                >
                  <ExternalLink className="size-3.5" />
                </a>
              </Button>
            </div>
          </>
        ) : (
          <>
            {hint || imageFailed ? (
              <AlertCircle className="size-5 shrink-0 text-red-400" />
            ) : (
              <UserRound
                className="size-6 shrink-0 text-fg-subtle"
                strokeWidth={1.5}
              />
            )}
            <div className="min-w-0 flex-1">
              <p
                role={hint || imageFailed ? 'alert' : undefined}
                className={cn(
                  'text-[11px] leading-relaxed',
                  hint || imageFailed ? 'text-red-400' : 'text-fg-muted',
                )}
              >
                {hint
                  ? hint
                  : imageFailed
                    ? t('states.imageFailed')
                    : t('states.prompt')}
              </p>
              {tiny ? null : (
                <p className="text-[10px] text-fg-subtle">
                  {hint || imageFailed
                    ? t('states.retryHint')
                    : t('states.hint')}
                </p>
              )}
            </div>
            {imageFailed ? (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 shrink-0 px-2"
                onClick={resolve}
              >
                {t('actions.retry')}
              </Button>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}

