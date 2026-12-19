import { useRef, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  Loader2,
  MapPin,
  Search,
  Smartphone,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useWidgetI18n } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import {
  isValidChinaMobile,
  maskPhone,
  normalizePhoneInput,
  type PhoneCarrierCode,
  type PhoneLookupResult,
} from './phone-db'
import { loadPhoneDatabase } from './phone-data'
import zhCNMessages from './i18n/zh-CN'

type LookupStatus = 'idle' | 'loading' | 'done' | 'notFound' | 'error'
type Translate = ReturnType<typeof useWidgetI18n<typeof zhCNMessages>>['t']

function carrierLabel(code: PhoneCarrierCode, t: Translate): string {
  switch (code) {
    case 1:
      return t('carriers.carrier1')
    case 2:
      return t('carriers.carrier2')
    case 3:
      return t('carriers.carrier3')
    case 4:
      return t('carriers.carrier4')
    case 5:
      return t('carriers.carrier5')
    case 6:
      return t('carriers.carrier6')
    default:
      return t('carriers.carrier0')
  }
}

function DetailCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-lg bg-tile/40 px-2 py-1.5">
      <p className="truncate text-[9px] tracking-wide text-fg-subtle">{label}</p>
      <p className="truncate text-[11px] font-medium text-fg" title={value}>
        {value}
      </p>
    </div>
  )
}

export default function PhoneLookupBody() {
  const { t } = useWidgetI18n<typeof zhCNMessages>('phone-lookup')
  const [phone, setPhone] = useState('')
  const [result, setResult] = useState<PhoneLookupResult | null>(null)
  const [status, setStatus] = useState<LookupStatus>('idle')
  const [hint, setHint] = useState('')
  const requestRef = useRef(0)

  async function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    const normalized = normalizePhoneInput(phone)
    setPhone(normalized)
    setHint('')
    if (!isValidChinaMobile(normalized)) {
      setResult(null)
      setStatus('idle')
      setHint(t('states.invalid'))
      return
    }

    const request = requestRef.current + 1
    requestRef.current = request
    setStatus('loading')
    setResult(null)
    try {
      const database = await loadPhoneDatabase(t)
      if (request !== requestRef.current) return
      const found = database.lookup(normalized)
      if (!found) {
        setStatus('notFound')
        return
      }
      setResult(found)
      setStatus('done')
    } catch {
      if (request !== requestRef.current) return
      setStatus('error')
    }
  }

  function clear() {
    requestRef.current += 1
    setPhone('')
    setResult(null)
    setHint('')
    setStatus('idle')
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[10px] font-medium tracking-wide text-fg-subtle">
          <Smartphone className="size-3.5 text-accent" />
          {t('labels.offline')}
        </span>
        {phone || result ? (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={clear}
            aria-label={t('actions.clear')}
            title={t('actions.clear')}
          >
            <X className="size-3.5" />
          </Button>
        ) : null}
      </div>

      <form onSubmit={submit} className="flex shrink-0 items-center gap-1.5">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-fg-subtle" />
          <Input
            value={phone}
            onChange={(event) => {
              setPhone(normalizePhoneInput(event.target.value))
              setHint('')
              if (result) {
                setResult(null)
                setStatus('idle')
              }
            }}
            placeholder={t('fields.placeholder')}
            aria-label={t('fields.phone')}
            inputMode="tel"
            autoComplete="off"
            spellCheck={false}
            maxLength={20}
            className={cn(
              'h-8 min-w-0 pl-8 pr-2.5 text-[12px] tabular-nums',
              hint && 'border-red-400/60 focus:border-red-400/60 focus:ring-red-400/15',
            )}
          />
        </div>
        <Button
          type="submit"
          size="sm"
          className="h-8 shrink-0 px-3"
          disabled={status === 'loading'}
        >
          {t('actions.query')}
        </Button>
      </form>

      {hint ? (
        <p className="shrink-0 text-[10px] leading-relaxed text-red-400" role="alert">
          {hint}
        </p>
      ) : null}

      {status === 'loading' ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 rounded-xl bg-tile/40 px-4 text-center text-fg-subtle">
          <Loader2 className="size-5 animate-spin" />
          <p className="text-[11px]">{t('states.loading')}</p>
        </div>
      ) : status === 'error' ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 rounded-xl bg-tile/40 px-4 text-center text-fg-subtle">
          <AlertCircle className="size-5 text-red-400" />
          <p className="text-[11px] leading-relaxed">{t('states.loadFailed')}</p>
          <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => void submit()}>
            {t('actions.query')}
          </Button>
        </div>
      ) : status === 'notFound' ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 rounded-xl bg-tile/40 px-4 text-center text-fg-subtle">
          <MapPin className="size-5" />
          <p className="text-[11px]">{t('states.notFound')}</p>
        </div>
      ) : result ? (
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto rounded-xl bg-tile/40 px-3 py-2.5">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <p className="truncate text-[15px] font-semibold tracking-[0.01em] text-fg">
              {maskPhone(result.phone)}
            </p>
            <span className="shrink-0 rounded-full bg-accent/12 px-2 py-1 text-[10px] font-medium text-accent">
              {carrierLabel(result.carrier, t)}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <DetailCell
              label={t('labels.province')}
              value={result.province || t('labels.unknown')}
            />
            <DetailCell
              label={t('labels.city')}
              value={result.city || t('labels.unknown')}
            />
            <DetailCell
              label={t('labels.postal')}
              value={result.zipCode || t('labels.unknown')}
            />
            <DetailCell
              label={t('labels.areaCode')}
              value={result.areaCode || t('labels.unknown')}
            />
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 rounded-xl bg-tile/40 px-4 text-center text-fg-subtle">
          <MapPin className="size-5" />
          <p className="text-[11px] leading-relaxed">{t('states.empty')}</p>
        </div>
      )}

      <p className="shrink-0 text-[9px] leading-relaxed text-fg-subtle">
        {t('states.privacy')}
      </p>
    </div>
  )
}
