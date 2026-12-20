import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  SettingsCard,
  SettingsRowList,
  SettingsSection,
} from '@/components/settings/SettingsSection'
import { seedSitesForLocale } from '@/config/seed-sites'
import { useApp } from '@/store/app-store'
import type { LinkItem } from '@/types'
import { CategoryHeader } from './site/CategoryHeader'
import { CategoryRail } from './site/CategoryRail'
import { LinkListCard } from './site/LinkListCard'
import { SiteLinkDialog } from './site/SiteLinkDialog'
import { SiteManageDialogs } from './site/SiteManageDialogs'
import { useSiteSettingsDnd } from './site/use-site-settings-dnd'
import { useI18n } from '@/lib/i18n'

export function SiteSettings() {
  const { t, locale } = useI18n()
  const {
    sites,
    addCategory,
    renameCategory,
    deleteCategory,
    toggleCategory,
    moveCategory,
    restoreDefaultCategories,
    addLink,
    updateLink,
    deleteLink,
    toggleLink,
    moveLink,
  } = useApp()

  const [selectedCategoryId, setSelectedCategoryId] = useState(sites.categories[0]?.id ?? '')
  const [categoryDialog, setCategoryDialog] = useState(false)
  const [renamingCategory, setRenamingCategory] = useState<{ id: string; name: string } | null>(null)
  const [deletingCategory, setDeletingCategory] = useState<{ id: string; name: string } | null>(null)
  const [linkDialogOpen, setLinkDialogOpen] = useState(false)
  const [editingLink, setEditingLink] = useState<LinkItem | null>(null)
  const [deletingLink, setDeletingLink] = useState<LinkItem | null>(null)

  useEffect(() => {
    if (!sites.categories.some((category) => category.id === selectedCategoryId)) {
      setSelectedCategoryId(sites.categories[0]?.id ?? '')
    }
  }, [sites.categories, selectedCategoryId])

  const { sensors, onCategoryDragEnd, onLinkDragEnd } = useSiteSettingsDnd({
    categories: sites.categories,
    moveCategory,
    moveLink,
  })

  const selectedCategory = sites.categories.find((category) => category.id === selectedCategoryId)
  const seedSites = useMemo(() => seedSitesForLocale(locale), [locale])
  const missingSeedCount = seedSites.categories.filter(
    (category) => !sites.categories.some((item) => item.id === category.id),
  ).length

  const selectedLinks = useMemo(
    () => selectedCategory?.groups.flatMap((group) => group.links) ?? [],
    [selectedCategory],
  )

  return (
    <div className="space-y-7">
      <SettingsSection
        title={t('settingsPanels.categories')}
        description={t('settingsPanels.categoriesDescription')}
      >
        <SettingsCard>
          <SettingsRowList>
            <CategoryRail
              categories={sites.categories}
              selectedCategoryId={selectedCategoryId}
              sensors={sensors}
              missingSeedCount={missingSeedCount}
              onDragEnd={onCategoryDragEnd}
              onSelect={setSelectedCategoryId}
              onCreate={() => setCategoryDialog(true)}
              onRestoreDefaults={() => {
                restoreDefaultCategories()
                toast.success(t('settingsPanels.categoryRestored', { count: missingSeedCount }))
              }}
            />
          </SettingsRowList>
        </SettingsCard>
      </SettingsSection>

      {selectedCategory ? (
        <SettingsSection
          title={t('settingsPanels.sites')}
          description={t('settingsPanels.sitesDescription')}
        >
          <SettingsCard>
            <SettingsRowList>
              <CategoryHeader
                category={selectedCategory}
                onToggle={() => toggleCategory(selectedCategory.id)}
                onRename={() =>
                  setRenamingCategory({
                    id: selectedCategory.id,
                    name: selectedCategory.name,
                  })
                }
                onDelete={() =>
                  setDeletingCategory({
                    id: selectedCategory.id,
                    name: selectedCategory.name,
                  })
                }
              />
              <LinkListCard
                links={selectedLinks}
                sensors={sensors}
                onDragEnd={onLinkDragEnd}
                onEdit={(link) => {
                  setEditingLink(link)
                  setLinkDialogOpen(true)
                }}
                onDelete={setDeletingLink}
                onToggle={toggleLink}
                onAdd={() => {
                  setEditingLink(null)
                  setLinkDialogOpen(true)
                }}
              />
            </SettingsRowList>
          </SettingsCard>
        </SettingsSection>
      ) : null}

      <SiteLinkDialog
        open={linkDialogOpen}
        onOpenChange={setLinkDialogOpen}
        sites={sites}
        selectedCategory={selectedCategory}
        editingLink={editingLink}
        onAddLink={addLink}
        onUpdateLink={updateLink}
        onMoveLink={moveLink}
      />

      <SiteManageDialogs
        categoryDialog={categoryDialog}
        onCategoryDialogChange={setCategoryDialog}
        onCreateCategory={(name) => {
          addCategory(name)
          toast.success(t('settingsPanels.categoryCreated'))
        }}
        renamingCategory={renamingCategory}
        onRenamingCategoryChange={setRenamingCategory}
        onRenameCategory={renameCategory}
        deletingCategory={deletingCategory}
        onDeletingCategoryChange={setDeletingCategory}
        onDeleteCategory={deleteCategory}
        deletingLink={deletingLink}
        onDeletingLinkChange={(value) => {
          if (!value) setDeletingLink(null)
        }}
        onDeleteLink={deleteLink}
      />
    </div>
  )
}
