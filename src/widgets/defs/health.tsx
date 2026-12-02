import { useMemo } from 'react'
import { HeartPulse } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import {
  bmiCategory,
  calculateBmi,
  calculateBmr,
  calculateBodyFat,
  type BmiTone,
  type HealthSex,
} from '@/lib/model/widgets/local-tools'
import { useCardViewport } from '@/widgets/kit/viewport'
import { useWidgetCard } from '@/widgets/kit/card-context'
import { defineWidget } from '@/widgets/define-widget'

function parseNumber(value: string) {
  const parsed = Number.parseFloat(value.replace(',', '.'))
  return Number.isFinite(parsed) ? parsed : 0
}

function format(value: number, digits = 1) {
  return value > 0 ? value.toFixed(digits) : '—'
}

const TONE_CLASS: Record<BmiTone, string> = {
  low: 'text-sky-500',
  normal: 'text-accent',
  high: 'text-amber-500',
  obese: 'text-red-500',
  muted: 'text-fg-subtle',
}

const HEALTH_DEFAULTS: {
  heightCm: string
  weightKg: string
  age: string
  sex: HealthSex
} = {
  heightCm: '170',
  weightKg: '65',
  age: '30',
  sex: 'male',
}

function MetricField({
  label,
  value,
  unit,
  min,
  max,
  showLabel,
  onChange,
}: {
  label: string
  value: string
  unit: string
  min: number
  max: number
  showLabel: boolean
  onChange: (value: string) => void
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      {showLabel ? (
        <span className="truncate text-[10px] tracking-wide text-fg-subtle">{label}</span>
      ) : null}
      <div className="relative">
        <Input
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={showLabel ? undefined : label}
          aria-label={label}
          className="h-8 appearance-none pr-6 text-[12px] tabular-nums [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-fg-subtle">
          {unit}
        </span>
      </div>
    </label>
  )
}

function ResultTile({
  label,
  value,
  unit,
  caption,
  tone,
  compact,
  solo,
  hideMeta,
}: {
  label: string
  value: string
  unit: string
  caption: string
  tone?: string
  compact: boolean
  solo: boolean
  hideMeta: boolean
}) {
  const showCaption = !hideMeta || Boolean(tone)

  return (
    <div
      className={cn(
        'flex min-w-0 flex-col rounded-xl bg-tile/50 px-2.5',
        solo
          ? 'justify-center gap-1 px-1.5 py-2'
          : hideMeta
            ? 'justify-center gap-0.5 px-1.5 py-2'
            : compact
              ? 'justify-center py-1.5'
              : 'justify-between py-2.5',
      )}
    >
      <span
        className={cn(
          'truncate tracking-wide text-fg-subtle',
          solo ? 'text-[10px] leading-none' : hideMeta ? 'text-[9px]' : 'text-[10px]',
        )}
      >
        {label}
      </span>
      <span className="flex min-w-0 items-baseline gap-1">
        <span
          className={cn(
            'font-light leading-tight tabular-nums text-fg',
            solo
              ? hideMeta
                ? 'text-base leading-none'
                : 'text-xl leading-none'
              : hideMeta
                ? 'text-sm leading-tight'
                : compact
                  ? 'text-sm'
                  : 'text-lg',
          )}
        >
          {value}
        </span>
        {hideMeta ? null : (
          <span className="shrink-0 text-[9px] text-fg-subtle">
            {unit}
          </span>
        )}
      </span>
      {showCaption ? (
        <span className={cn('truncate text-[10px]', tone ?? 'text-fg-subtle')}>{caption}</span>
      ) : null}
    </div>
  )
}

export function HealthBody() {
  const { width, height } = useCardViewport()
  const { data, update } = useWidgetCard(HEALTH_DEFAULTS)
  const heightCm = typeof data.heightCm === 'string' ? data.heightCm : HEALTH_DEFAULTS.heightCm
  const weightKg = typeof data.weightKg === 'string' ? data.weightKg : HEALTH_DEFAULTS.weightKg
  const age = typeof data.age === 'string' ? data.age : HEALTH_DEFAULTS.age
  const sex: HealthSex = data.sex === 'female' ? 'female' : 'male'

  const twoRows = height > 0 && height < 150
  const compact = !twoRows && height > 0 && height < 190
  const narrow = width > 0 && width < 300
  const hideMeta = width > 0 && width < 240
  const showLabels = !compact && !narrow
  const inputColumns = !narrow && (width === 0 || width >= 320) ? 4 : 2
  const showNote = !twoRows && height >= 240

  const metrics = useMemo(() => {
    const heightValue = parseNumber(heightCm)
    const weightValue = parseNumber(weightKg)
    const ageValue = parseNumber(age)
    const bmi = calculateBmi(weightValue, heightValue)
    const bodyFat = calculateBodyFat(bmi, ageValue, sex)
    const bmr = calculateBmr({
      heightCm: heightValue,
      weightKg: weightValue,
      age: ageValue,
      sex,
    })
    return { bmi, bodyFat, bmr }
  }, [heightCm, weightKg, age, sex])

  const category = bmiCategory(metrics.bmi)

  return (
    <div
      className={cn(
        'flex min-h-0 flex-col',
        twoRows || compact ? 'h-full gap-2' : 'h-full gap-3',
      )}
    >
      <div className="grid min-h-0 flex-1 auto-rows-fr grid-cols-3 gap-1.5">
        <ResultTile
          label="BMI"
          value={format(metrics.bmi)}
          unit=""
          caption={category.label}
          tone={TONE_CLASS[category.tone]}
          compact={compact}
          solo={twoRows}
          hideMeta={hideMeta}
        />
        <ResultTile
          label="体脂率"
          value={format(metrics.bodyFat)}
          unit="%"
          caption="Deurenberg 估算"
          compact={compact}
          solo={twoRows}
          hideMeta={hideMeta}
        />
        <ResultTile
          label="BMR"
          value={format(metrics.bmr, 0)}
          unit="kcal"
          caption="Mifflin-St Jeor"
          compact={compact}
          solo={twoRows}
          hideMeta={hideMeta}
        />
      </div>

      {twoRows ? null : (
        <>
          <div
            className="grid shrink-0 gap-1.5"
            style={{ gridTemplateColumns: `repeat(${inputColumns}, minmax(0, 1fr))` }}
          >
            <MetricField
              label="身高"
              value={heightCm}
              unit="cm"
              min={80}
              max={250}
              showLabel={showLabels}
              onChange={(value) => update({ heightCm: value })}
            />
            <MetricField
              label="体重"
              value={weightKg}
              unit="kg"
              min={20}
              max={300}
              showLabel={showLabels}
              onChange={(value) => update({ weightKg: value })}
            />
            <MetricField
              label="年龄"
              value={age}
              unit="岁"
              min={10}
              max={120}
              showLabel={showLabels}
              onChange={(value) => update({ age: value })}
            />
            <div className="flex min-w-0 flex-col gap-1">
              {showLabels ? (
                <span className="truncate text-[10px] tracking-wide text-fg-subtle">性别</span>
              ) : null}
              <div
                role="group"
                aria-label="性别"
                className={cn(
                  'flex items-center rounded-xl border border-panel-border bg-field p-0.5',
                  'h-8',
                )}
              >
                {(
                  [
                    ['male', '男'],
                    ['female', '女'],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => update({ sex: value })}
                    aria-pressed={sex === value}
                    className={cn(
                      'h-full min-w-0 flex-1 rounded-[9px] text-[11px] transition-colors',
                      sex === value
                        ? 'bg-accent font-medium text-accent-fg shadow-sm'
                        : 'text-fg-subtle hover:bg-tile hover:text-fg',
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {showNote ? (
            <p className="shrink-0 text-[10px] leading-relaxed text-fg-subtle">
              体脂率和 BMR 为公式估算，仅供健康参考，不能替代医学检测。
            </p>
          ) : null}
        </>
      )}
    </div>
  )
}

export default defineWidget({
  id: 'health',
  title: 'BMI · 体脂 · BMR',
  description: '根据身高体重估算 BMI、体脂率与基础代谢',
  icon: HeartPulse,
  category: '生活',
  order: 190,
  autoAdd: true,
  size: { w: 4, h: 4 },
  maxRows: 4,
  Body: HealthBody,
})
