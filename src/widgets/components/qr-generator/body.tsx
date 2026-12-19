import { useEffect, useState } from 'react'
import { Check, Copy, Download, LoaderCircle, QrCode, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import {
  QR_MAX_TEXT_LENGTH,
  createQrDataUrl,
  type QrErrorCorrection,
} from '@/lib/model/widgets/qrcode'
import { useCardViewport } from '@/widgets/kit/viewport'
import { useWidgetCard } from '@/widgets/kit/card-context'
import { useWidgetI18n } from '@/lib/i18n'
import zhCNMessages from './i18n/zh-CN'

const LEVELS: QrErrorCorrection[] = ['L', 'M', 'Q', 'H']

const QR_DEFAULTS: { text: string; level: QrErrorCorrection } = {
  text: '',
  level: 'M',
}

function isQrLevel(value: unknown): value is QrErrorCorrection {
  return value === 'L' || value === 'M' || value === 'Q' || value === 'H'
}

export default function QrGeneratorBody() {
  const { t } = useWidgetI18n<typeof zhCNMessages>('qr-generator')
  const { width, height } = useCardViewport()
  const { data: config, update } = useWidgetCard(QR_DEFAULTS)
  const text = typeof config.text === 'string' ? config.text : ''
  const level = isQrLevel(config.level) ? config.level : 'M'
  const [dataUrl, setDataUrl] = useState('')
  const [error, setError] = useState('')
  const [generating, setGenerating] = useState(false)
  const [copied, setCopied] = useState(false)

  const content = text.trim()
  const narrow = width > 0 && width < 260
  const tiny = height > 0 && height < 170
  const compact = !tiny && height > 0 && height < 240
  const showLevel = height === 0 || height >= 190

  useEffect(() => {
    if (!content) {
      setDataUrl('')
      setError('')
      setGenerating(false)
      return
    }
    if (content.length > QR_MAX_TEXT_LENGTH) {
      setDataUrl('')
      setError(t('states.tooLong', { count: QR_MAX_TEXT_LENGTH }))
      setGenerating(false)
      return
    }

    let cancelled = false
    setGenerating(true)
    const timer = window.setTimeout(() => {
      createQrDataUrl(content, level, 512)
        .then((url) => {
          if (cancelled) return
          setDataUrl(url)
          setError('')
          setGenerating(false)
        })
        .catch(() => {
          if (cancelled) return
          setDataUrl('')
          setError(t('states.invalid'))
          setGenerating(false)
        })
    }, 160)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [content, level, t])

  function copyContent() {
    if (!content) return
    void navigator.clipboard?.writeText(content).then(() => {
      setCopied(true)
      toast.success(t('states.copied'))
      window.setTimeout(() => setCopied(false), 1200)
    })
  }

  const levelSelect = showLevel ? (
    <Select
      value={level}
      onValueChange={(value) => update({ level: value as QrErrorCorrection })}
    >
      <SelectTrigger
        aria-label={t('fields.level')}
        className={cn('px-2', tiny ? 'h-7 text-[10px]' : 'h-8 text-[11px]')}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {LEVELS.map((item) => (
          <SelectItem key={item} value={item}>
            {item} · {t(`levels.${item}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ) : null

  const actions = (
    <div className="flex items-center gap-0.5">
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={copyContent}
        disabled={!content}
        aria-label={t('actions.copy')}
      >
        {copied ? <Check className="size-3.5 text-accent" /> : <Copy className="size-3.5" />}
      </Button>
      {dataUrl ? (
        <Button asChild variant="ghost" size="icon-sm">
          <a href={dataUrl} download="flyleaf-qrcode.png" aria-label={t('actions.download')}>
            <Download className="size-3.5" />
          </a>
        </Button>
      ) : (
        <Button variant="ghost" size="icon-sm" disabled aria-label={t('actions.download')}>
          <Download className="size-3.5" />
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => update({ text: '' })}
        disabled={!text}
        aria-label={t('actions.clear')}
      >
        <X className="size-3.5" />
      </Button>
    </div>
  )

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      {tiny ? (
        <>
          <div className="flex shrink-0 items-start gap-1">
            <Textarea
              value={text}
              onChange={(event) => update({ text: event.target.value })}
              placeholder={t('placeholders.input')}
              aria-label={t('fields.content')}
              rows={1}
              className="h-9 min-h-0 flex-1 resize-none py-1.5 text-[11px] leading-relaxed"
            />
            <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--line)] bg-white">
              {dataUrl ? (
                <img
                  src={dataUrl}
                  alt={t('states.thumbnail')}
                  className="size-full object-contain p-0.5"
                />
              ) : (
                <QrCode className="size-4 text-fg-subtle" />
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {levelSelect}
            <div className="ml-auto">{actions}</div>
          </div>
          {error ? (
            <p className="line-clamp-1 shrink-0 text-[10px] text-red-500">{error}</p>
          ) : null}
        </>
      ) : narrow ? (
        <div className="flex shrink-0 flex-col gap-1">
          <Textarea
            value={text}
            onChange={(event) => update({ text: event.target.value })}
            placeholder={t('placeholders.realtime')}
            aria-label={t('fields.content')}
            rows={1}
            className={cn(
              'min-h-0 w-full resize-none py-1.5 leading-relaxed',
              tiny ? 'h-9 text-[11px]' : compact ? 'h-12 text-xs' : 'h-14 text-[13px]',
            )}
          />
          <div className="flex items-center gap-1">
            {levelSelect}
            <div className="ml-auto">{actions}</div>
          </div>
        </div>
      ) : (
        <div className="flex shrink-0 items-start gap-1.5">
          <Textarea
            value={text}
            onChange={(event) => update({ text: event.target.value })}
            placeholder={t('placeholders.realtime')}
            aria-label={t('fields.content')}
            rows={2}
            className={cn(
              'min-h-0 flex-1 resize-none py-2 leading-relaxed',
              tiny ? 'h-11 text-[11px]' : compact ? 'h-14 text-xs' : 'h-16 text-[13px]',
            )}
          />
          <div className="flex shrink-0 flex-col gap-1">
            {levelSelect}
            {actions}
          </div>
        </div>
      )}

      {tiny ? null : (
        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-xl border border-[var(--line)] bg-field/50 p-2">
          {dataUrl ? (
            <img
              src={dataUrl}
              alt={t('states.preview')}
              className="max-h-full max-w-full rounded-lg bg-white p-1.5 shadow-sm"
            />
          ) : (
            <div className="flex flex-col items-center gap-1.5 text-center text-fg-subtle">
              <QrCode className="size-8" strokeWidth={1.5} />
              <p className="text-[11px] leading-relaxed">
                {error ? error : t('states.empty')}
              </p>
            </div>
          )}
          {generating && dataUrl ? (
            <div className="absolute inset-0 flex items-center justify-center bg-black/25 backdrop-blur-[1px]">
              <LoaderCircle className="size-5 animate-spin text-white" />
            </div>
          ) : null}
        </div>
      )}

      {error && dataUrl ? <p className="shrink-0 text-[11px] text-red-500">{error}</p> : null}
      {!tiny && dataUrl ? (
        <p className="shrink-0 text-center text-[10px] text-fg-subtle">
          {t('states.generated')}
        </p>
      ) : null}
    </div>
  )
}
