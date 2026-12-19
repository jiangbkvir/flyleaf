import { useMemo } from 'react'
import { Input } from '@/components/ui/input'
import { SegmentedControl } from '@/components/SegmentedControl'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import {
  convertArea,
  convertDataSize,
  convertLength,
  convertTemperature,
  convertWeight,
  formatConvertedValue,
  type AreaUnit,
  type DataUnit,
  type LengthUnit,
  type TempUnit,
  type WeightUnit,
} from '@/lib/model/widgets/local-tools'
import { useCardViewport } from '@/widgets/kit/viewport'
import { useWidgetCard } from '@/widgets/kit/card-context'
import { useWidgetI18n } from '@/lib/i18n'
import zhCNMessages from './i18n/zh-CN'

type ConvertCategory = 'length' | 'weight' | 'area' | 'data' | 'temp'

const LENGTH_UNITS: LengthUnit[] = ['m', 'km', 'cm', 'mm', 'inch', 'foot', 'mile', 'chi']
const WEIGHT_UNITS: WeightUnit[] = ['kg', 'g', 'jin', 'liang', 'ton', 'lb', 'oz']
const AREA_UNITS: AreaUnit[] = ['sqm', 'mu', 'hectare', 'sqkm', 'sqft']
const DATA_UNITS: DataUnit[] = ['b', 'kb', 'mb', 'gb', 'tb']
const TEMP_UNITS: TempUnit[] = ['c', 'f', 'k']

const CATEGORIES: ConvertCategory[] = ['length', 'weight', 'area', 'data', 'temp']

export default function ConverterBody() {
  const { t, locale } = useWidgetI18n<typeof zhCNMessages>('converter')
  const { height } = useCardViewport()
  const { data: config, update } = useWidgetCard({
    category: 'length' as ConvertCategory,
    value: '1',
    from: 'm',
    to: 'km',
  })
  const { category, value, from, to } = config

  function changeCategory(next: ConvertCategory) {
    if (next === 'length') {
      update({ category: next, from: 'm', to: 'km' })
    } else if (next === 'weight') {
      update({ category: next, from: 'kg', to: 'lb' })
    } else if (next === 'area') {
      update({ category: next, from: 'sqm', to: 'mu' })
    } else if (next === 'data') {
      update({ category: next, from: 'mb', to: 'gb' })
    } else {
      update({ category: next, from: 'c', to: 'f' })
    }
  }

  const units: string[] =
    category === 'length'
      ? LENGTH_UNITS
      : category === 'weight'
        ? WEIGHT_UNITS
        : category === 'area'
          ? AREA_UNITS
          : category === 'data'
            ? DATA_UNITS
            : TEMP_UNITS
  const labels = Object.fromEntries(units.map((unit) => [unit, t(`units.${unit as keyof typeof zhCNMessages.units}`)]))
  const numeric = Number.parseFloat(value)

  const result = useMemo(() => {
    if (!Number.isFinite(numeric)) return Number.NaN
    if (category === 'length') {
      return convertLength(numeric, from as LengthUnit, to as LengthUnit)
    }
    if (category === 'weight') {
      return convertWeight(numeric, from as WeightUnit, to as WeightUnit)
    }
    if (category === 'area') {
      return convertArea(numeric, from as AreaUnit, to as AreaUnit)
    }
    if (category === 'data') {
      return convertDataSize(numeric, from as DataUnit, to as DataUnit)
    }
    return convertTemperature(numeric, from as TempUnit, to as TempUnit)
  }, [category, numeric, from, to])
  const compact = height > 0 && height < 190
  const roomy = height >= 200

  return (
    <div className="flex h-full min-h-0 flex-col">
      <SegmentedControl
        value={category}
        options={CATEGORIES.map((value) => ({ value, label: t(`categories.${value}`) }))}
        onChange={changeCategory}
        className="shrink-0"
        size="compact"
      />
      <div
        className={cn(
          'flex min-h-0 flex-1 flex-col',
          roomy ? 'justify-evenly' : 'justify-center',
          compact ? 'gap-1.5 py-1' : 'gap-2 py-2',
        )}
      >
        <div className="flex items-center gap-2">
          <Input
            type="number"
            aria-label={t('value')}
            value={value}
            onChange={(event) => update({ value: event.target.value })}
            className={cn('flex-1 text-xs', compact ? 'h-8' : 'h-9')}
          />
          <Select value={from} onValueChange={(next) => update({ from: next })}>
            <SelectTrigger
              className={cn('w-24 text-xs', compact ? 'h-8' : 'h-9')}
              aria-label={t('from')}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {units.map((unit) => (
                <SelectItem key={unit} value={unit}>
                  {labels[unit]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <div
            className={cn(
              'flex-1 rounded-xl bg-tile/60 px-3 text-right text-[13px] tabular-nums text-fg',
              compact ? 'h-8 py-1.5' : 'h-9 py-2',
            )}
          >
            {formatConvertedValue(result, locale)}
          </div>
          <Select value={to} onValueChange={(next) => update({ to: next })}>
            <SelectTrigger
              className={cn('w-24 text-xs', compact ? 'h-8' : 'h-9')}
              aria-label={t('to')}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {units.map((unit) => (
                <SelectItem key={unit} value={unit}>
                  {labels[unit]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {compact ? null : (
        <p className="shrink-0 text-center text-[11px] text-fg-subtle">
          {labels[from]} → {labels[to]}
        </p>
      )}
    </div>
  )
}
