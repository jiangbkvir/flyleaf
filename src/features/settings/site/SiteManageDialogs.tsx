import { ConfirmDialog } from '@/components/ConfirmDialog'
import { TextPromptDialog } from '@/components/TextPromptDialog'
import { useI18n } from '@/lib/i18n'
import {
  siteCategoryLabel,
  siteLinkTitle,
} from '@/lib/model/bookmarks/site-display'

interface SiteManageDialogsProps {
  categoryDialog: boolean
  onCategoryDialogChange: (open: boolean) => void
  onCreateCategory: (name: string) => void
  renamingCategory: { id: string; name: string } | null
  onRenamingCategoryChange: (value: { id: string; name: string } | null) => void
  onRenameCategory: (id: string, name: string) => void
  deletingCategory: { id: string; name: string } | null
  onDeletingCategoryChange: (value: { id: string; name: string } | null) => void
  onDeleteCategory: (id: string) => void
  deletingLink: { id: string; title: string } | null
  onDeletingLinkChange: (value: { id: string; title: string } | null) => void
  onDeleteLink: (id: string) => void
}

export function SiteManageDialogs({
  categoryDialog,
  onCategoryDialogChange,
  onCreateCategory,
  renamingCategory,
  onRenamingCategoryChange,
  onRenameCategory,
  deletingCategory,
  onDeletingCategoryChange,
  onDeleteCategory,
  deletingLink,
  onDeletingLinkChange,
  onDeleteLink,
}: SiteManageDialogsProps) {
  const { t } = useI18n()

  return (
    <>
      <TextPromptDialog
        open={categoryDialog}
        onOpenChange={onCategoryDialogChange}
        title={t('settingsSite.createCategory')}
        label={t('settingsSite.categoryName')}
        placeholder={t('settingsSite.categoryPlaceholder')}
        confirmLabel={t('common.create')}
        onSubmit={onCreateCategory}
      />

      <TextPromptDialog
        open={Boolean(renamingCategory)}
        onOpenChange={(open) => {
          if (!open) onRenamingCategoryChange(null)
        }}
        title={t('settingsSite.renameCategory')}
        label={t('settingsSite.categoryName')}
        initialValue={renamingCategory?.name ?? ''}
        onSubmit={(name) => {
          if (renamingCategory) onRenameCategory(renamingCategory.id, name)
          onRenamingCategoryChange(null)
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingCategory)}
        onOpenChange={(open) => {
          if (!open) onDeletingCategoryChange(null)
        }}
        title={t('settingsSite.deleteCategoryTitle', {
          name: deletingCategory
            ? siteCategoryLabel(t, deletingCategory)
            : '',
        })}
        description={t('settingsSite.deleteCategoryDescription')}
        onConfirm={() => {
          if (deletingCategory) onDeleteCategory(deletingCategory.id)
          onDeletingCategoryChange(null)
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingLink)}
        onOpenChange={(open) => {
          if (!open) onDeletingLinkChange(null)
        }}
        title={t('settingsSite.deleteLinkTitle', {
          name: deletingLink ? siteLinkTitle(t, deletingLink) : '',
        })}
        description={t('settingsSite.deleteLinkDescription')}
        onConfirm={() => {
          if (deletingLink) onDeleteLink(deletingLink.id)
          onDeletingLinkChange(null)
        }}
      />
    </>
  )
}
