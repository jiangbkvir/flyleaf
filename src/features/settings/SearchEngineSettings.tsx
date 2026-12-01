import { useMemo, useState } from 'react'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Eye, EyeOff, GripVertical, Pencil, Plus, RotateCcw, Star, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { ENGINE_CATEGORIES } from '@/config/search-engines'
import { EngineIcon } from '@/features/search/EngineIcon'
import { useApp } from '@/store/app-store'
import type { SearchEngine, SearchEngineCategory } from '@/types'
import { cn } from '@/lib/utils'
import { SettingsSection } from '@/components/settings/SettingsSection'

function SortableEngineRow({
  engine,
  active,
  onToggle,
  onActivate,
  onEdit,
  onDelete,
}: {
  engine: SearchEngine
  active: boolean
  onToggle: () => void
  onActivate: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: engine.id,
  })

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex items-center gap-2 rounded-xl border border-transparent px-1.5 py-1.5 transition hover:border-[var(--line)] hover:bg-tile',
        isDragging && 'z-20 border-accent/40 bg-tile opacity-80 shadow-lg',
      )}
    >
      <button
        type="button"
        className="flex size-6 shrink-0 cursor-grab items-center justify-center rounded text-fg-subtle active:cursor-grabbing"
        aria-label="拖动排序"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-3.5" />
      </button>
      <EngineIcon host={engine.host} name={engine.name} color={engine.color} className="size-5" />
      <button type="button" onClick={onActivate} className="min-w-0 flex-1 text-left">
        <span className="block truncate text-[13px] font-medium text-fg">{engine.name}</span>
        <span className="block truncate text-[10px] text-fg-subtle">{engine.category}</span>
      </button>
      {active ? <Star className="size-3.5 fill-current text-accent" /> : null}
      {!engine.builtin ? (
        <button
          type="button"
          onClick={onEdit}
          className="flex size-7 items-center justify-center rounded-full text-fg-subtle transition hover:bg-black/10 hover:text-fg"
          aria-label="编辑"
        >
          <Pencil className="size-3.5" />
        </button>
      ) : null}
      {!engine.builtin ? (
        <button
          type="button"
          onClick={onDelete}
          className="flex size-7 items-center justify-center rounded-full text-fg-subtle transition hover:bg-red-500/10 hover:text-red-500"
          aria-label="删除"
        >
          <Trash2 className="size-3.5" />
        </button>
      ) : null}
      <Switch checked={engine.enabled} onCheckedChange={onToggle} aria-label="启用搜索引擎" />
    </div>
  )
}

const EMPTY_FORM = {
  name: '',
  category: '搜索' as SearchEngineCategory,
  urlTemplate: '',
  host: '',
}

export function SearchEngineSettings() {
  const {
    engines,
    settings,
    updateSearch,
    addEngine,
    updateEngine,
    deleteEngine,
    toggleEngine,
    moveEngine,
    restoreEngines,
  } = useApp()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<SearchEngine | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [deleting, setDeleting] = useState<SearchEngine | null>(null)
  const [confirmRestore, setConfirmRestore] = useState(false)
  const [filter, setFilter] = useState('')

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const sorted = useMemo(
    () =>
      [...engines]
        .sort((a, b) => a.order - b.order)
        .filter(
          (engine) =>
            !filter.trim() ||
            engine.name.toLowerCase().includes(filter.trim().toLowerCase()),
        ),
    [engines, filter],
  )
  const enabled = sorted.filter((engine) => engine.enabled)
  const hidden = sorted.filter((engine) => !engine.enabled)

  function openAdd() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setDialogOpen(true)
  }

  function openEdit(engine: SearchEngine) {
    setEditing(engine)
    setForm({
      name: engine.name,
      category: engine.category,
      urlTemplate: engine.urlTemplate,
      host: engine.host ?? '',
    })
    setDialogOpen(true)
  }

  function saveEngine() {
    if (!form.name.trim()) {
      toast.error('请填写引擎名称')
      return
    }
    if (!form.urlTemplate.includes('{q}')) {
      toast.error('搜索地址必须包含 {q} 占位符')
      return
    }
    const duplicate = engines.some(
      (engine) =>
        engine.id !== editing?.id &&
        engine.name.trim().toLowerCase() === form.name.trim().toLowerCase(),
    )
    if (duplicate) {
      toast.error('已存在同名搜索引擎')
      return
    }
    if (editing) {
      updateEngine(editing.id, {
        name: form.name.trim(),
        category: form.category,
        urlTemplate: form.urlTemplate.trim(),
        host: form.host.trim() || undefined,
      })
      toast.success('搜索引擎已更新')
    } else {
      addEngine({
        name: form.name,
        category: form.category,
        urlTemplate: form.urlTemplate,
        host: form.host,
      })
      toast.success('已添加自定义搜索引擎')
    }
    setDialogOpen(false)
  }

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const overEngine = engines.find((engine) => engine.id === over.id)
    if (overEngine) moveEngine(String(active.id), overEngine.order)
  }

  return (
    <div className="space-y-7">
      <SettingsSection
        title="搜索引擎"
        description="拖动排序、开关显隐；点击名称可设为当前默认引擎。"
      >
        <div className="flex gap-2">
          <Input
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="搜索引擎"
            className="h-9 rounded-full"
          />
          <Button size="sm" className="shrink-0" onClick={openAdd}>
            <Plus className="size-3.5" />
            添加
          </Button>
        </div>

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext
            items={enabled.map((engine) => engine.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-1">
              {enabled.map((engine) => (
                <SortableEngineRow
                  key={engine.id}
                  engine={engine}
                  active={settings.search.engineId === engine.id}
                  onToggle={() => toggleEngine(engine.id)}
                  onActivate={() => updateSearch({ engineId: engine.id })}
                  onEdit={() => openEdit(engine)}
                  onDelete={() => setDeleting(engine)}
                />
              ))}
              {enabled.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[var(--line)] px-3 py-6 text-center text-xs text-fg-subtle">
                  至少启用一个搜索引擎
                </p>
              ) : null}
            </div>
          </SortableContext>
        </DndContext>
      </SettingsSection>

      {hidden.length > 0 ? (
        <SettingsSection title={`已隐藏 · ${hidden.length}`} description="开关即可恢复到搜索框。">
          <div className="space-y-1">
            {hidden.map((engine) => (
              <div
                key={engine.id}
                className="flex items-center gap-2.5 rounded-xl px-1.5 py-1.5 hover:bg-tile"
              >
                <EyeOff className="size-3.5 shrink-0 text-fg-subtle" />
                <EngineIcon host={engine.host} name={engine.name} color={engine.color} className="size-5" />
                <span className="min-w-0 flex-1 truncate text-[13px] text-fg-muted">
                  {engine.name}
                </span>
                <button
                  type="button"
                  onClick={() => toggleEngine(engine.id)}
                  className="flex items-center gap-1 rounded-full px-2 py-1 text-[11px] text-fg-subtle transition hover:bg-tile hover:text-fg"
                >
                  <Eye className="size-3.5" />
                  恢复
                </button>
              </div>
            ))}
          </div>
        </SettingsSection>
      ) : null}

      <Button
        variant="secondary"
        size="sm"
        className="w-full"
        onClick={() => setConfirmRestore(true)}
      >
        <RotateCcw className="size-3.5" />
        恢复默认搜索引擎
      </Button>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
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
            <Button variant="secondary" size="sm" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button size="sm" onClick={saveEngine}>
              {editing ? '保存' : '添加'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
        title={`删除「${deleting?.name ?? ''}」？`}
        description="自定义搜索引擎删除后无法恢复。"
        onConfirm={() => {
          if (deleting) deleteEngine(deleting.id)
          setDeleting(null)
        }}
      />

      <ConfirmDialog
        open={confirmRestore}
        onOpenChange={setConfirmRestore}
        title="恢复默认搜索引擎？"
        description="自定义引擎与隐藏状态将被清除，恢复为 51 个内置引擎。"
        confirmLabel="恢复默认"
        onConfirm={restoreEngines}
      />
    </div>
  )
}
