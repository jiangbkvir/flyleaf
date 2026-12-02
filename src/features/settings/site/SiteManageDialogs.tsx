import { ConfirmDialog } from '@/components/ConfirmDialog'
import { TextPromptDialog } from '@/components/TextPromptDialog'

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
  return (
    <>
      <TextPromptDialog
        open={categoryDialog}
        onOpenChange={onCategoryDialogChange}
        title="新建分类"
        label="分类名称"
        placeholder="例如：收藏夹"
        confirmLabel="创建"
        onSubmit={onCreateCategory}
      />

      <TextPromptDialog
        open={Boolean(renamingCategory)}
        onOpenChange={(open) => {
          if (!open) onRenamingCategoryChange(null)
        }}
        title="重命名分类"
        label="分类名称"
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
        title={`删除分类「${deletingCategory?.name ?? ''}」？`}
        description="分类下的所有分组与网址都会一并删除。"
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
        title={`删除「${deletingLink?.title ?? ''}」？`}
        description="删除后无法撤销，可通过备份恢复。"
        onConfirm={() => {
          if (deletingLink) onDeleteLink(deletingLink.id)
          onDeletingLinkChange(null)
        }}
      />
    </>
  )
}
