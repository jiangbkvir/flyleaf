import { LinkFormDialog } from '@/components/LinkFormDialog'
import type { BookmarkCategory, LinkItem, SiteData } from '@/types'

interface LinkInput {
  title: string
  url: string
  icon?: string
  description?: string
}

interface SiteLinkDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  sites: SiteData
  selectedCategory?: BookmarkCategory
  editingLink: LinkItem | null
  onAddLink: (groupId: string, data: LinkInput) => void
  onUpdateLink: (id: string, data: LinkInput) => void
  onMoveLink: (linkId: string, groupId: string, index: number) => void
}

export function SiteLinkDialog({
  open,
  onOpenChange,
  sites,
  selectedCategory,
  editingLink,
  onAddLink,
  onUpdateLink,
  onMoveLink,
}: SiteLinkDialogProps) {
  return (
    <LinkFormDialog
      open={open}
      onOpenChange={onOpenChange}
      initial={editingLink ?? undefined}
      mode={editingLink ? 'edit' : 'add'}
      defaultGroupId={
        editingLink
          ? sites.categories
              .flatMap((category) => category.groups)
              .find((group) => group.links.some((link) => link.id === editingLink.id))?.id
          : selectedCategory?.groups[0]?.id
      }
      onSubmit={(data, groupId) => {
        if (editingLink) {
          onUpdateLink(editingLink.id, data)
          const currentGroup = sites.categories
            .flatMap((category) => category.groups)
            .find((group) => group.links.some((link) => link.id === editingLink.id))
          if (currentGroup && currentGroup.id !== groupId) {
            const target = sites.categories
              .flatMap((category) => category.groups)
              .find((group) => group.id === groupId)
            onMoveLink(editingLink.id, groupId, target?.links.length ?? 0)
          }
        } else {
          onAddLink(groupId, data)
        }
      }}
    />
  )
}
