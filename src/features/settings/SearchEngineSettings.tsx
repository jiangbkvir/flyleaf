import { useState } from 'react'
import { DndContext, closestCenter } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Input } from '@/components/ui/input'
import {
  SettingsActionRow,
  SettingsCard,
  SettingsField,
  SettingsRowList,
  SettingsSection,
} from '@/components/settings/SettingsSection'
import { EngineFormDialog, type EngineFormValues } from './engines/EngineFormDialog'
import { HiddenEngineList } from './engines/HiddenEngineList'
import { SortableEngineRow } from './engines/SortableEngineRow'
import { useEngineSettings } from './engines/use-engine-settings'
import { useApp } from '@/store/app-store'
import type { SearchEngine } from '@/types'

export function SearchEngineSettings() {
  const { engines, settings, addEngine, updateEngine, deleteEngine, restoreEngines } = useApp()
  const {
    filter,
    setFilter,
    sensors,
    enabled,
    hidden,
    onDragEnd,
    toggleEngine,
    activateEngine,
  } = useEngineSettings()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<SearchEngine | null>(null)
  const [deleting, setDeleting] = useState<SearchEngine | null>(null)
  const [confirmRestore, setConfirmRestore] = useState(false)

  function openAdd() {
    setEditing(null)
    setDialogOpen(true)
  }

  function openEdit(engine: SearchEngine) {
    setEditing(engine)
    setDialogOpen(true)
  }

  function saveEngine(form: EngineFormValues) {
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

  return (
    <div className="space-y-7">
      <SettingsSection
        title="搜索引擎"
        description="拖动排序、开关显隐；点击名称可设为当前默认引擎。"
      >
        <SettingsCard>
          <SettingsField label="搜索引擎" htmlFor="settings-engine-filter">
            <div className="flex gap-2">
              <Input
                id="settings-engine-filter"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                placeholder="搜索引擎"
                className="h-11 rounded-xl sm:h-9"
              />
              <Button
                size="sm"
                className="h-11 shrink-0 rounded-xl px-4 sm:h-9"
                onClick={openAdd}
              >
                <Plus className="size-3.5" />
                添加
              </Button>
            </div>
          </SettingsField>
        </SettingsCard>

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SettingsCard>
            <SettingsRowList>
              <SortableContext
                items={enabled.map((engine) => engine.id)}
                strategy={verticalListSortingStrategy}
              >
                {enabled.map((engine) => (
                  <SortableEngineRow
                    key={engine.id}
                    engine={engine}
                    active={settings.search.engineId === engine.id}
                    onToggle={() => toggleEngine(engine.id)}
                    onActivate={() => activateEngine(engine.id)}
                    onEdit={() => openEdit(engine)}
                    onDelete={() => setDeleting(engine)}
                  />
                ))}
              </SortableContext>
              {enabled.length === 0 ? (
                <p className="px-3.5 py-6 text-center text-xs text-fg-subtle">
                  至少启用一个搜索引擎
                </p>
              ) : null}
            </SettingsRowList>
          </SettingsCard>
        </DndContext>
      </SettingsSection>

      {hidden.length > 0 ? (
        <SettingsSection title={`已隐藏 · ${hidden.length}`} description="开关即可恢复到搜索框。">
          <SettingsCard>
            <HiddenEngineList engines={hidden} onRestore={toggleEngine} />
          </SettingsCard>
        </SettingsSection>
      ) : null}

      <SettingsCard>
        <SettingsActionRow
          icon={<RotateCcw />}
          label="恢复默认搜索引擎"
          onClick={() => setConfirmRestore(true)}
        />
      </SettingsCard>

      <EngineFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        onSubmit={saveEngine}
      />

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
