import { useEffect, useState } from 'react'
import { Check, Copy, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { generatePassword } from '@/lib/model/widgets/local-tools'
import { useCardViewport } from '@/widgets/kit/viewport'
import { useWidgetCard } from '@/widgets/kit/card-context'
import { useWidgetI18n } from '@/lib/i18n'
import zhCNMessages from './i18n/zh-CN'

function CopyButton({ value, label, copiedLabel }: { value: string; label: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false)
  function copy() {
    void navigator.clipboard?.writeText(value).then(() => {
      setCopied(true)
      toast.success(copiedLabel)
      window.setTimeout(() => setCopied(false), 1200)
    })
  }
  return (
    <Button variant="ghost" size="icon-sm" onClick={copy} aria-label={label}>
      {copied ? <Check className="size-3.5 text-accent" /> : <Copy className="size-3.5" />}
    </Button>
  )
}

export default function PasswordBody() {
  const { t } = useWidgetI18n<typeof zhCNMessages>('password')
  const { height } = useCardViewport()
  const { data: config, update } = useWidgetCard({
    length: 16,
    lowercase: true,
    uppercase: true,
    numbers: true,
    symbols: true,
  })
  const { length, lowercase, uppercase, numbers, symbols } = config
  const [password, setPassword] = useState('')

  useEffect(() => {
    setPassword(generatePassword({ length, lowercase, uppercase, numbers, symbols }))
  }, [length, lowercase, uppercase, numbers, symbols])

  function refresh() {
    setPassword(generatePassword({ length, lowercase, uppercase, numbers, symbols }))
  }

  const tiny = height > 0 && height < 150
  const compact = height > 0 && height < 190
  const distribute = height >= 200

  return (
    <div
      className={cn(
        'flex h-full min-h-0 flex-col',
        tiny ? 'gap-1.5' : compact ? 'gap-2' : 'gap-3',
        distribute && 'justify-between',
      )}
    >
      <div
        className={cn(
          'flex shrink-0 items-center gap-1 rounded-xl border border-panel-border bg-field transition focus-within:border-accent/60 focus-within:ring-2 focus-within:ring-accent/20',
          tiny ? 'px-1.5 py-0.5' : 'px-2 py-1.5',
        )}
      >
        <Input
          readOnly
          value={password}
          aria-label={t('fields.generated')}
          className={cn(
            'min-w-0 flex-1 border-0 bg-transparent px-1 font-mono text-fg shadow-none focus:ring-0',
            tiny ? 'h-7 text-[12px]' : 'h-8 text-[13px]',
          )}
        />
        <CopyButton value={password} label={t('actions.copy')} copiedLabel={t('actions.copied')} />
        <Button variant="ghost" size="icon-sm" onClick={refresh} aria-label={t('actions.refresh')}>
          <RefreshCw className="size-3.5" />
        </Button>
      </div>
      {tiny ? (
        <div className="flex shrink-0 items-center gap-2 text-[10px] text-fg-muted">
          <span className="shrink-0">{t('fields.length')}</span>
          <Slider
            min={4}
            max={64}
            step={1}
            value={[length]}
            onValueChange={([value]) => update({ length: value })}
            aria-label={t('fields.passwordLength')}
            className="flex-1"
          />
          <span className="w-5 shrink-0 text-right tabular-nums text-fg">{length}</span>
        </div>
      ) : (
        <div className="shrink-0">
          <div className="mb-1.5 flex items-center justify-between text-[12px] text-fg-muted">
            <span>{t('fields.length')}</span>
            <span className="tabular-nums text-fg">{length}</span>
          </div>
          <Slider
            min={4}
            max={64}
            step={1}
            value={[length]}
            onValueChange={([value]) => update({ length: value })}
            aria-label={t('fields.passwordLength')}
          />
        </div>
      )}
      <div>
        <div
          className={cn(
            'grid',
            tiny ? 'grid-cols-4 gap-1' : 'grid-cols-2 gap-x-2 gap-y-2',
          )}
        >
          {(
            [
              [t('options.lowercase'), lowercase, (checked: boolean) => update({ lowercase: checked })],
              [t('options.uppercase'), uppercase, (checked: boolean) => update({ uppercase: checked })],
              [t('options.numbers'), numbers, (checked: boolean) => update({ numbers: checked })],
              [t('options.symbols'), symbols, (checked: boolean) => update({ symbols: checked })],
            ] as const
          ).map(([label, checked, setChecked]) => (
            <label
              key={label}
              title={tiny ? label : undefined}
              aria-label={tiny ? label : undefined}
              className={cn(
                'flex items-center text-fg-muted',
                tiny
                  ? 'justify-center'
                  : 'justify-between gap-2 text-[12px]',
              )}
            >
              {tiny ? null : label}
              <Switch checked={checked} onCheckedChange={setChecked} />
            </label>
          ))}
        </div>
      </div>
    </div>
  )
}
