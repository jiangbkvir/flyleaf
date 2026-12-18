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

type ConvertCategory = 'length' | 'weight' | 'area' | 'data' | 'temp'

const LENGTH_UNITS: LengthUnit[] = ['m', 'km', 'cm', 'mm', 'inch', 'foot', 'mile', 'chi']
const WEIGHT_UNITS: WeightUnit[] = ['kg', 'g', 'jin', 'liang', 'ton', 'lb', 'oz']
const AREA_UNITS: AreaUnit[] = ['sqm', 'mu', 'hectare', 'sqkm', 'sqft']
const DATA_UNITS: DataUnit[] = ['b', 'kb', 'mb', 'gb', 'tb']
const TEMP_UNITS: TempUnit[] = ['c', 'f', 'k']

const LENGTH_LABELS: Record<string, string> = {
  m: '米',
  km: '千米',
  cm: '厘米',
  mm: '毫米',
  inch: '英寸',
  foot: '英尺',
  mile: '英里',
  chi: '市尺',
}

const WEIGHT_LABELS: Record<string, string> = {
  kg: '千克',
  g: '克',
  jin: '斤',
  liang: '两',
  ton: '吨',
  lb: '磅',
  oz: '盎司',
}

const AREA_LABELS: Record<string, string> = {
  sqm: '平方米',
  mu: '亩',
  hectare: '公顷',
  sqkm: '平方千米',
  sqft: '平方英尺',
}

const DATA_LABELS: Record<string, string> = {
  b: 'B',
  kb: 'KB',
  mb: 'MB',
  gb: 'GB',
  tb: 'TB',
}

const TEMP_LABELS: Record<string, string> = {
  c: '摄氏度',
  f: '华氏度',
  k: '开尔文',
}

const CATEGORY_OPTIONS: Array<{ value: ConvertCategory; label: string }> = [
  { value: 'length', label: '长度' },
  { value: 'weight', label: '重量' },
  { value: 'area', label: '面积' },
  { value: 'data', label: '数据' },
  { value: 'temp', label: '温度' },
]

export default function ConverterBody() {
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
  const labels: Record<string, string> =
    category === 'length'
      ? LENGTH_LABELS
      : category === 'weight'
        ? WEIGHT_LABELS
        : category === 'area'
          ? AREA_LABELS
          : category === 'data'
            ? DATA_LABELS
            : TEMP_LABELS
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
        options={CATEGORY_OPTIONS}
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
            value={value}
            onChange={(event) => update({ value: event.target.value })}
            className={cn('flex-1 text-xs', compact ? 'h-8' : 'h-9')}
          />
          <Select value={from} onValueChange={(next) => update({ from: next })}>
            <SelectTrigger
              className={cn('w-24 text-xs', compact ? 'h-8' : 'h-9')}
              aria-label="从"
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
            {formatConvertedValue(result)}
          </div>
          <Select value={to} onValueChange={(next) => update({ to: next })}>
            <SelectTrigger
              className={cn('w-24 text-xs', compact ? 'h-8' : 'h-9')}
              aria-label="到"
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
