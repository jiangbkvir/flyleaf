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
import type { SearchEngine, SearchEngineCategory } from '@/types'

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
  const [form, setForm] = useState<EngineFormValues>(() => formFromEngine(editing))

  useEffect(() => {
    if (open) setForm(formFromEngine(editing))
  }, [open, editing])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-6" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{editing ? '编辑搜索引擎' : '添加自定义搜索引擎'}</DialogTitle>
          <DialogDescription>
            在搜索地址中使用 <code className="rounded bg-tile px-1">{"{q}"}</code>{' '}
            代表搜索词，例如 https://example.com/search?q={'{q}'}
          </DialogDescription>
        </DialogHeader>
        <div className="mt-5 space-y-3.5">
          <div>
            <Label htmlFor="engine-name">名称</Label>
            <Input
              id="engine-name"
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              placeholder="例如：站内搜索"
            />
          </div>
          <div>
            <Label htmlFor="engine-category">分类</Label>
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
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="engine-url">搜索地址</Label>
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
            <Label htmlFor="engine-host">图标域名（可选）</Label>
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
            取消
          </Button>
          <Button size="sm" onClick={() => onSubmit(form)}>
            {editing ? '保存' : '添加'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
