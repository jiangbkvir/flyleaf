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
import { useI18n } from '@/lib/i18n'
import { engineDisplayName } from '@/lib/model/search/engine-display'

export function SearchEngineSettings() {
  const { engines, settings, addEngine, updateEngine, deleteEngine, restoreEngines } = useApp()
  const { t } = useI18n()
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
      toast.error(t('settingsPanels.fillEngineName'))
      return
    }
    if (!form.urlTemplate.includes('{q}')) {
      toast.error(t('settingsPanels.engineTemplate'))
      return
    }
    const duplicate = engines.some(
      (engine) =>
        engine.id !== editing?.id &&
        engine.name.trim().toLowerCase() === form.name.trim().toLowerCase(),
    )
    if (duplicate) {
      toast.error(t('settingsPanels.duplicateEngine'))
      return
    }
    if (editing) {
      updateEngine(editing.id, {
        name: form.name.trim(),
        category: form.category,
        urlTemplate: form.urlTemplate.trim(),
        host: form.host.trim() || undefined,
      })
      toast.success(t('settingsPanels.engineUpdated'))
    } else {
      addEngine({
        name: form.name,
        category: form.category,
        urlTemplate: form.urlTemplate,
        host: form.host,
      })
      toast.success(t('settingsPanels.engineAdded'))
    }
    setDialogOpen(false)
  }

  return (
    <div className="space-y-7">
      <SettingsSection
        title={t('settingsPanels.searchEngines')}
        description={t('settingsPanels.searchEnginesDescription')}
      >
        <SettingsCard>
          <SettingsField label={t('settingsPanels.searchEngines')} htmlFor="settings-engine-filter">
            <div className="flex gap-2">
              <Input
                id="settings-engine-filter"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                placeholder={t('search.enginePlaceholder')}
                className="h-11 rounded-xl sm:h-9"
              />
              <Button
                size="sm"
                className="h-11 shrink-0 rounded-xl px-4 sm:h-9"
                onClick={openAdd}
              >
                <Plus className="size-3.5" />
                {t('settingsPanels.addEngine')}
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
                  {t('settingsPanels.atLeastOneEngine')}
                </p>
              ) : null}
            </SettingsRowList>
          </SettingsCard>
        </DndContext>
      </SettingsSection>

      {hidden.length > 0 ? (
        <SettingsSection title={t('settingsPanels.hiddenEngines', { count: hidden.length })} description={t('settingsPanels.hiddenEnginesDescription')}>
          <SettingsCard>
            <HiddenEngineList engines={hidden} onRestore={toggleEngine} />
          </SettingsCard>
        </SettingsSection>
      ) : null}

      <SettingsCard>
        <SettingsActionRow
          icon={<RotateCcw />}
          label={t('settingsPanels.restoreEngines')}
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
        title={t('settingsPanels.deleteEngineTitle', {
          name: deleting ? engineDisplayName(t, deleting) : '',
        })}
        description={t('settingsPanels.deleteEngineDescription')}
        onConfirm={() => {
          if (deleting) deleteEngine(deleting.id)
          setDeleting(null)
        }}
      />

      <ConfirmDialog
        open={confirmRestore}
        onOpenChange={setConfirmRestore}
        title={t('settingsPanels.restoreEnginesTitle')}
        description={t('settingsPanels.restoreEnginesDescription')}
        confirmLabel={t('settingsPanels.restore')}
        onConfirm={restoreEngines}
      />
    </div>
  )
}
