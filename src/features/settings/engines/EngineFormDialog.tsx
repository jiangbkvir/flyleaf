import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ENGINE_CATEGORIES } from '@/config/search-engines'
import { useI18n } from '@/lib/i18n'
import type { SearchEngine, SearchEngineCategory } from '@/types'
import {
  ENGINE_CATEGORY_IDS,
  type EngineCategoryMessageKey,
} from './categories'

export interface EngineFormValues {
  name: string
  category: SearchEngineCategory
  urlTemplate: string
  host: string
}

const EMPTY_FORM: EngineFormValues = {
  name: '',
  category: '搜索',
  urlTemplate: '',
  host: '',
}

function formFromEngine(engine: SearchEngine | null): EngineFormValues {
  if (!engine) return EMPTY_FORM
  return {
    name: engine.name,
    category: engine.category,
    urlTemplate: engine.urlTemplate,
    host: engine.host ?? '',
  }
}

export function EngineFormDialog({
  open,
  onOpenChange,
  editing,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing: SearchEngine | null
  onSubmit: (values: EngineFormValues) => void
}) {
  const { t } = useI18n()
  const [form, setForm] = useState<EngineFormValues>(() => formFromEngine(editing))

  useEffect(() => {
    if (open) setForm(formFromEngine(editing))
  }, [open, editing])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-6" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>
            {editing
              ? t('settingsEngine.editTitle')
              : t('settingsEngine.addTitle')}
          </DialogTitle>
          <DialogDescription>
            {t('settingsEngine.description')}
          </DialogDescription>
        </DialogHeader>
        <div className="mt-5 space-y-3.5">
          <div>
            <Label htmlFor="engine-name">{t('settingsEngine.name')}</Label>
            <Input
              id="engine-name"
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              placeholder={t('settingsEngine.namePlaceholder')}
            />
          </div>
          <div>
            <Label htmlFor="engine-category">{t('settingsEngine.category')}</Label>
            <Select
              value={form.category}
              onValueChange={(value) =>
                setForm((current) => ({ ...current, category: value as SearchEngineCategory }))
              }
            >
              <SelectTrigger id="engine-category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ENGINE_CATEGORIES.map((category) => (
                  <SelectItem key={category} value={category}>
                    {t(
                      `engineCategories.${ENGINE_CATEGORY_IDS[category]}` as EngineCategoryMessageKey,
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="engine-url">{t('settingsEngine.searchUrl')}</Label>
            <Input
              id="engine-url"
              value={form.urlTemplate}
              onChange={(event) =>
                setForm((current) => ({ ...current, urlTemplate: event.target.value }))
              }
              placeholder="https://example.com/search?q={q}"
              spellCheck={false}
            />
          </div>
          <div>
            <Label htmlFor="engine-host">{t('settingsEngine.iconHost')}</Label>
            <Input
              id="engine-host"
              value={form.host}
              onChange={(event) => setForm((current) => ({ ...current, host: event.target.value }))}
              placeholder="example.com"
              spellCheck={false}
            />
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button size="sm" onClick={() => onSubmit(form)}>
            {editing ? t('common.save') : t('common.add')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
