import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from 'react'
import { Check, Copy, ExternalLink, ImagePlus, LoaderCircle, ScanLine, Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  QR_IMAGE_MAX_BYTES,
  decodeQrPixels,
  fitQrDecodeSize,
  isHttpUrl,
  qrImageFileError,
} from '@/lib/model/widgets/qrcode'
import {
  LocalizedError,
  localizedErrorMessage,
  useWidgetI18n,
} from '@/lib/i18n'
import { useCardViewport } from '@/widgets/kit/viewport'
import zhCNMessages from './i18n/zh-CN'

type Translate = ReturnType<typeof useWidgetI18n<typeof zhCNMessages>>['t']

function loadImage(src: string, t: Translate): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new LocalizedError(t('states.imageLoad')))
    image.src = src
  })
}

async function decodeQrFile(file: File, t: Translate): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const image = await loadImage(url, t)
    const fitted = fitQrDecodeSize(image.naturalWidth, image.naturalHeight)
    if (!fitted.width || !fitted.height) {
      throw new LocalizedError(t('states.dimensions'))
    }

    const canvas = document.createElement('canvas')
    canvas.width = fitted.width
    canvas.height = fitted.height
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) throw new LocalizedError(t('states.unsupported'))

    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, fitted.width, fitted.height)
    context.drawImage(image, 0, 0, fitted.width, fitted.height)
    const pixels = context.getImageData(0, 0, fitted.width, fitted.height)
    const value = decodeQrPixels(pixels.data, fitted.width, fitted.height)
    if (!value) throw new LocalizedError(t('states.notFound'))
    return value
  } finally {
    URL.revokeObjectURL(url)
  }
}

export default function QrDecoderBody() {
  const { t, formatNumber } = useWidgetI18n<typeof zhCNMessages>('qr-decoder')
  const { height } = useCardViewport()
  const inputRef = useRef<HTMLInputElement>(null)
  const objectUrlRef = useRef('')
  const [previewUrl, setPreviewUrl] = useState('')
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [copied, setCopied] = useState(false)

  const tiny = height > 0 && height < 170
  const compact = !tiny && height > 0 && height < 240
  const showHint = height === 0 || height >= 190

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    }
  }, [])

  async function handleFile(file: File) {
    const fileError = qrImageFileError(file, (key, params) =>
      t(`states.${key}`, params ? { count: params.count } : undefined),
    )
    if (fileError) {
      setError(fileError)
      toast.error(fileError)
      return
    }

    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    const url = URL.createObjectURL(file)
    objectUrlRef.current = url
    setPreviewUrl(url)
    setResult('')
    setError('')
    setLoading(true)

    try {
      const value = await decodeQrFile(file, t)
      setResult(value)
      toast.success(t('states.success'))
    } catch (reason) {
      const message = localizedErrorMessage(reason, t('states.error'))
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  function onPick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) void handleFile(file)
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragging(false)
    const file = event.dataTransfer.files?.[0]
    if (file) void handleFile(file)
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (!loading) inputRef.current?.click()
    }
  }

  function reset() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = ''
    }
    setPreviewUrl('')
    setResult('')
    setError('')
    setLoading(false)
  }

  function copyResult() {
    if (!result) return
    void navigator.clipboard?.writeText(result).then(() => {
      setCopied(true)
      toast.success(t('states.copied'))
      window.setTimeout(() => setCopied(false), 1200)
    })
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onPick} />

      <div
        role="button"
        tabIndex={0}
        aria-label={t('states.choose')}
        onClick={() => {
          if (!loading) inputRef.current?.click()
        }}
        onKeyDown={onKeyDown}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setDragging(false)
          }
        }}
        onDrop={onDrop}
        className={cn(
          'relative flex min-h-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1.5 overflow-hidden rounded-xl border border-dashed p-2 text-center outline-none transition',
          dragging
            ? 'border-accent bg-accent/10'
            : 'border-panel-border bg-field/50 hover:border-accent/40 hover:bg-tile',
        )}
      >
        {previewUrl ? (
          <img
            src={previewUrl}
            alt={t('states.pending')}
            className="max-h-full max-w-full rounded-lg object-contain"
          />
        ) : (
          <>
            <ScanLine
              className={cn(tiny ? 'size-6' : 'size-8', 'text-fg-subtle')}
              strokeWidth={1.5}
            />
            {tiny ? null : (
              <p className="text-[11px] leading-relaxed text-fg-subtle">
                {t('states.prompt')}
                <br />
                {t('states.local')}
              </p>
            )}
          </>
        )}

        {dragging ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-accent/15 text-accent backdrop-blur-[1px]">
            <ImagePlus className="size-5" />
            <span className="text-[11px] font-medium">{t('states.drop')}</span>
          </div>
        ) : null}

        {loading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/35 text-white backdrop-blur-[1px]">
            <LoaderCircle className="size-5 animate-spin" />
            <span className="text-[11px]">{t('states.loading')}</span>
          </div>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={loading}
        >
          <Upload className="size-3.5" />
          {t('actions.choose')}
        </Button>
        {previewUrl ? (
          <Button variant="ghost" size="sm" onClick={reset}>
            <X className="size-3.5" />
            {t('actions.clear')}
          </Button>
        ) : null}
        {showHint ? (
          <span className="ml-auto text-[10px] text-fg-subtle">
            {t('states.max', { count: formatNumber(QR_IMAGE_MAX_BYTES / 1024 / 1024) })}
          </span>
        ) : null}
      </div>

      {error ? <p className="shrink-0 text-[11px] leading-snug text-red-500">{error}</p> : null}

      {result ? (
        <div className="flex shrink-0 flex-col gap-1 border-t border-[var(--line)] pt-2">
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-medium tracking-wide text-fg-subtle">{t('states.result')}</span>
            <div className="ml-auto flex items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={copyResult}
                aria-label={t('actions.copy')}
              >
                {copied ? (
                  <Check className="size-3.5 text-accent" />
                ) : (
                  <Copy className="size-3.5" />
                )}
              </Button>
              {isHttpUrl(result) ? (
                <Button asChild variant="ghost" size="icon-sm">
                  <a
                    href={result.trim()}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={t('actions.open')}
                  >
                    <ExternalLink className="size-3.5" />
                  </a>
                </Button>
              ) : null}
            </div>
          </div>
          <p
            className={cn(
              'overflow-y-auto break-all rounded-lg border border-[var(--line)] bg-field px-2 py-1.5 leading-relaxed text-fg',
              tiny
                ? 'max-h-16 text-[10px]'
                : compact
                  ? 'max-h-20 text-[11px]'
                  : 'max-h-28 text-[11px]',
            )}
          >
            {result}
          </p>
        </div>
      ) : null}
    </div>
  )
}
