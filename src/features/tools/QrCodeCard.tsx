import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from 'react'
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  ImagePlus,
  LoaderCircle,
  QrCode,
  ScanLine,
  Upload,
  X,
} from 'lucide-react'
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
  QR_IMAGE_MAX_BYTES,
  QR_MAX_TEXT_LENGTH,
  createQrDataUrl,
  decodeQrPixels,
  fitQrDecodeSize,
  isHttpUrl,
  qrImageFileError,
  type QrErrorCorrection,
} from '@/lib/qrcode'
import { useCardViewport } from './card-size'
import { useToolCardData } from './tool-card-context'

const LEVELS: Array<{ value: QrErrorCorrection; label: string; hint: string }> = [
  { value: 'L', label: 'L', hint: '容错 7%' },
  { value: 'M', label: 'M', hint: '容错 15%' },
  { value: 'Q', label: 'Q', hint: '容错 25%' },
  { value: 'H', label: 'H', hint: '容错 30%' },
]

const QR_DEFAULTS: { text: string; level: QrErrorCorrection } = {
  text: '',
  level: 'M',
}

function isQrLevel(value: unknown): value is QrErrorCorrection {
  return value === 'L' || value === 'M' || value === 'Q' || value === 'H'
}

export function QrGeneratorBody() {
  const { width, height } = useCardViewport()
  const { data: config, update } = useToolCardData(QR_DEFAULTS)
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
      setError(`内容不能超过 ${QR_MAX_TEXT_LENGTH} 个字符`)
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
          setError('内容过长或无法编码，请缩短后重试')
          setGenerating(false)
        })
    }, 160)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [content, level])

  function copyContent() {
    if (!content) return
    void navigator.clipboard?.writeText(content).then(() => {
      setCopied(true)
      toast.success('二维码内容已复制')
      window.setTimeout(() => setCopied(false), 1200)
    })
  }

  const levelSelect = showLevel ? (
    <Select
      value={level}
      onValueChange={(value) => update({ level: value as QrErrorCorrection })}
    >
      <SelectTrigger
        aria-label="二维码容错级别"
        className={cn('px-2', tiny ? 'h-7 text-[10px]' : 'h-8 text-[11px]')}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {LEVELS.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label} · {item.hint}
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
        aria-label="复制二维码内容"
      >
        {copied ? <Check className="size-3.5 text-accent" /> : <Copy className="size-3.5" />}
      </Button>
      {dataUrl ? (
        <Button asChild variant="ghost" size="icon-sm">
          <a href={dataUrl} download="flyleaf-qrcode.png" aria-label="下载二维码">
            <Download className="size-3.5" />
          </a>
        </Button>
      ) : (
        <Button variant="ghost" size="icon-sm" disabled aria-label="下载二维码">
          <Download className="size-3.5" />
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => update({ text: '' })}
        disabled={!text}
        aria-label="清空内容"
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
              placeholder="输入文字或链接"
              aria-label="二维码内容"
              rows={1}
              className="h-9 min-h-0 flex-1 resize-none py-1.5 text-[11px] leading-relaxed"
            />
            <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--line)] bg-white">
              {dataUrl ? (
                <img
                  src={dataUrl}
                  alt="二维码缩略图"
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
            placeholder="输入文字或链接，实时生成二维码"
            aria-label="二维码内容"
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
            placeholder="输入文字或链接，实时生成二维码"
            aria-label="二维码内容"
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
              alt="二维码预览"
              className="max-h-full max-w-full rounded-lg bg-white p-1.5 shadow-sm"
            />
          ) : (
            <div className="flex flex-col items-center gap-1.5 text-center text-fg-subtle">
              <QrCode className="size-8" strokeWidth={1.5} />
              <p className="text-[11px] leading-relaxed">
                {error ? error : '输入内容后自动生成二维码'}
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
          已生成 · 可下载 PNG 或复制原文
        </p>
      ) : null}
    </div>
  )
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('图片加载失败，请换一张图片'))
    image.src = src
  })
}

async function decodeQrFile(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const image = await loadImage(url)
    const fitted = fitQrDecodeSize(image.naturalWidth, image.naturalHeight)
    if (!fitted.width || !fitted.height) throw new Error('无法读取图片尺寸')

    const canvas = document.createElement('canvas')
    canvas.width = fitted.width
    canvas.height = fitted.height
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) throw new Error('当前浏览器不支持图片解析')

    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, fitted.width, fitted.height)
    context.drawImage(image, 0, 0, fitted.width, fitted.height)
    const pixels = context.getImageData(0, 0, fitted.width, fitted.height)
    const value = decodeQrPixels(pixels.data, fitted.width, fitted.height)
    if (!value) throw new Error('没有识别到二维码，请换一张更清晰的图片')
    return value
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function QrDecoderBody() {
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
    const fileError = qrImageFileError(file)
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
      const value = await decodeQrFile(file)
      setResult(value)
      toast.success('二维码解析成功')
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : '解析失败，请重试'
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
      toast.success('已复制解析结果')
      window.setTimeout(() => setCopied(false), 1200)
    })
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onPick}
      />

      <div
        role="button"
        tabIndex={0}
        aria-label="选择或拖入二维码图片"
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
            alt="待解析二维码"
            className="max-h-full max-w-full rounded-lg object-contain"
          />
        ) : (
          <>
            <ScanLine className={cn(tiny ? 'size-6' : 'size-8', 'text-fg-subtle')} strokeWidth={1.5} />
            {tiny ? null : (
              <p className="text-[11px] leading-relaxed text-fg-subtle">
                点击或拖入二维码图片
                <br />
                图片只在本地解析，不会上传
              </p>
            )}
          </>
        )}

        {dragging ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-accent/15 text-accent backdrop-blur-[1px]">
            <ImagePlus className="size-5" />
            <span className="text-[11px] font-medium">松开即可解析</span>
          </div>
        ) : null}

        {loading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/35 text-white backdrop-blur-[1px]">
            <LoaderCircle className="size-5 animate-spin" />
            <span className="text-[11px]">正在识别二维码…</span>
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
          选择图片
        </Button>
        {previewUrl ? (
          <Button variant="ghost" size="sm" onClick={reset}>
            <X className="size-3.5" />
            清除
          </Button>
        ) : null}
        {showHint ? (
          <span className="ml-auto text-[10px] text-fg-subtle">
            最大 {QR_IMAGE_MAX_BYTES / 1024 / 1024} MB
          </span>
        ) : null}
      </div>

      {error ? <p className="shrink-0 text-[11px] leading-snug text-red-500">{error}</p> : null}

      {result ? (
        <div className="flex shrink-0 flex-col gap-1 border-t border-[var(--line)] pt-2">
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-medium tracking-wide text-fg-subtle">解析结果</span>
            <div className="ml-auto flex items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={copyResult}
                aria-label="复制解析结果"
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
                    aria-label="打开解析出的链接"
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
              tiny ? 'max-h-16 text-[10px]' : compact ? 'max-h-20 text-[11px]' : 'max-h-28 text-[11px]',
            )}
          >
            {result}
          </p>
        </div>
      ) : null}
    </div>
  )
}
