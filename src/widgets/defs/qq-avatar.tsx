import { useState } from 'react'
import { AlertCircle, Check, Copy, ExternalLink, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import {
  isValidQq,
  normalizeQq,
  qqAvatarFallbackUrl,
  qqAvatarUrl,
} from '@/lib/model/widgets/qq-avatar'
import { useCardViewport } from '@/widgets/kit/viewport'
import { useWidgetCard } from '@/widgets/kit/card-context'
import { defineWidget } from '@/widgets/define-widget'

const QQ_AVATAR_DEFAULTS: { qq: string } = { qq: '' }

export function QqAvatarBody() {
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
      setHint('请输入 5–12 位、且不以 0 开头的 QQ 号')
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
        toast.success('头像链接已复制')
        window.setTimeout(() => setCopied(false), 1200)
      })
      .catch(() => toast.error('复制失败，请手动复制'))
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
          aria-label="QQ 号"
          aria-invalid={Boolean(hint)}
          placeholder="输入 QQ 号"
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
          解析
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
              alt={`QQ ${resolvedQq} 的头像`}
              onError={handleImageError}
              className={cn(
                'shrink-0 rounded-full bg-field object-cover ring-1 ring-[var(--line)]',
                avatarSize,
              )}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-medium text-fg">
                QQ {resolvedQq}
              </p>
              {tiny ? null : (
                <p className="truncate text-[10px] text-fg-subtle">
                  640 × 640 高清头像
                  {usingFallback ? ' · 已切换备用线路' : ''}
                </p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={copyLink}
                aria-label="复制头像链接"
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
                  aria-label="打开头像原图"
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
                    ? '头像加载失败，请稍后重试'
                    : '输入 QQ 号获取头像'}
              </p>
              {tiny ? null : (
                <p className="text-[10px] text-fg-subtle">
                  {hint || imageFailed
                    ? '点击解析或按 Enter 重试'
                    : '支持 5–12 位数字，按 Enter 快速解析'}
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
                重试
              </Button>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}

export default defineWidget({
  id: 'qq-avatar',
  title: 'QQ 头像解析',
  description: '输入 QQ 号查看、复制或打开高清头像',
  icon: UserRound,
  category: '工具',
  order: 235,
  autoAdd: true,
  size: { w: 4, h: 4 },
  maxRows: 4,
  Body: QqAvatarBody,
})
