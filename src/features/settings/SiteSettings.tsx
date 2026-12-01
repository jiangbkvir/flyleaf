import { useEffect, useMemo, useState } from 'react'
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
import {
  EyeOff,
  GripVertical,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { LinkFormDialog } from '@/components/LinkFormDialog'
import { Switch } from '@/components/ui/switch'
import { TextPromptDialog } from '@/components/TextPromptDialog'
import { LinkIcon } from '@/features/bookmarks/LinkCard'
import { SEED_SITES } from '@/config/seed-sites'
import { useApp } from '@/store/app-store'
import type { BookmarkCategory, BookmarkGroup, LinkItem } from '@/types'
import { cn, hostnameOf } from '@/lib/utils'

function SortableCategoryRow({
  category,
  selected,
  linkCount,
  onSelect,
}: {
  category: BookmarkCategory
  selected: boolean
  linkCount: number
  onSelect: () => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: category.id })

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex shrink-0 items-center gap-0.5 rounded-xl transition md:w-full',
        selected
          ? 'bg-[var(--panel)] text-fg shadow-sm'
          : 'text-fg-muted hover:bg-tile hover:text-fg',
        isDragging && 'z-20 bg-tile opacity-80 shadow-lg',
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        className="flex size-7 shrink-0 cursor-grab items-center justify-center rounded-lg text-fg-subtle transition hover:bg-tile hover:text-fg active:cursor-grabbing"
        aria-label={`拖动排序：${category.name}`}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-3.5" />
      </button>
      <button
        type="button"
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-1.5 rounded-xl px-2 py-2 text-left text-[12px] font-medium"
      >
        <span className="truncate">{category.name}</span>
        <span className="ml-auto text-[10px] text-fg-subtle">{linkCount}</span>
        {!category.visible ? <EyeOff className="size-3 text-fg-subtle" /> : null}
      </button>
    </div>
  )
}

function SortableLinkRow({
  link,
  onEdit,
  onDelete,
  onToggle,
}: {
  link: LinkItem
  onEdit: () => void
  onDelete: () => void
  onToggle: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: link.id,
  })

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex items-center gap-2 rounded-lg border border-transparent px-1 py-1.5 transition hover:border-[var(--line)] hover:bg-tile',
        isDragging && 'z-20 border-accent/40 bg-tile shadow-lg',
        !link.visible && 'opacity-45',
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
      <LinkIcon link={link} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12px] font-medium text-fg">{link.title}</p>
        <p className="truncate text-[10px] text-fg-subtle">{hostnameOf(link.url) || link.url}</p>
      </div>
      <Switch checked={link.visible} onCheckedChange={onToggle} aria-label="在首页显示" />
      <button
        type="button"
        onClick={onEdit}
        className="flex size-7 items-center justify-center rounded-full text-fg-subtle transition hover:bg-tile hover:text-fg"
        aria-label="编辑"
      >
        <Pencil className="size-3.5" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        className="flex size-7 items-center justify-center rounded-full text-fg-subtle transition hover:bg-red-500/10 hover:text-red-500"
        aria-label="删除"
      >
        <Trash2 className="size-3.5" />
      </button>
    </div>
  )
}

export function SiteSettings() {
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

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const selectedCategory = sites.categories.find((category) => category.id === selectedCategoryId)
  const missingSeedCount = SEED_SITES.categories.filter(
    (category) => !sites.categories.some((item) => item.id === category.id),
  ).length

  const selectedLinks = useMemo(
    () => selectedCategory?.groups.flatMap((group) => group.links) ?? [],
    [selectedCategory],
  )

  function onCategoryDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const overIndex = sites.categories.findIndex((category) => category.id === over.id)
    if (overIndex < 0) return
    moveCategory(String(active.id), overIndex)
  }

  function onLinkDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over) return
    const activeId = String(active.id)
    const overId = String(over.id)
    const sourceGroup = sites.categories
      .flatMap((category) => category.groups)
      .find((group) => group.links.some((link) => link.id === activeId))
    if (!sourceGroup) return

    const targetGroup: BookmarkGroup | undefined = sites.categories
      .flatMap((category) => category.groups)
      .find((group) => group.links.some((link) => link.id === overId))
    if (!targetGroup) return
    let targetIndex = targetGroup.links.findIndex((link) => link.id === overId)
    if (targetGroup.id === sourceGroup.id) {
      const sourceIndex = sourceGroup.links.findIndex((link) => link.id === activeId)
      if (sourceIndex < targetIndex) targetIndex -= 1
      if (sourceIndex === targetIndex) return
    }
    moveLink(activeId, targetGroup.id, Math.max(0, targetIndex))
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-2xl border border-[var(--line)] bg-tile p-1.5 md:flex-col md:overflow-visible">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={onCategoryDragEnd}
          >
            <SortableContext
              items={sites.categories.map((category) => category.id)}
              strategy={verticalListSortingStrategy}
            >
              {sites.categories.map((category) => (
                <SortableCategoryRow
                  key={category.id}
                  category={category}
                  selected={selectedCategoryId === category.id}
                  linkCount={category.groups.reduce(
                    (sum, group) => sum + group.links.length,
                    0,
                  )}
                  onSelect={() => setSelectedCategoryId(category.id)}
                />
              ))}
            </SortableContext>
          </DndContext>
          <button
            type="button"
            onClick={() => setCategoryDialog(true)}
            className="flex shrink-0 items-center justify-center gap-1 rounded-xl border border-dashed border-[var(--line)] px-3 py-2 text-[11px] text-fg-subtle transition hover:border-accent/40 hover:text-fg md:w-full"
          >
            <Plus className="size-3" />
            新建分类
          </button>
          {missingSeedCount > 0 ? (
            <button
              type="button"
              onClick={() => {
                restoreDefaultCategories()
                toast.success(`已补充 ${missingSeedCount} 个内置分类`)
              }}
              className="flex shrink-0 items-center justify-center gap-1 rounded-xl border border-dashed border-[var(--line)] px-3 py-2 text-[11px] text-fg-subtle transition hover:border-accent/40 hover:text-fg md:w-full"
            >
              <RotateCcw className="size-3" />
              恢复内置分类
            </button>
          ) : null}
        </div>
        <p className="px-2 text-[10px] text-fg-subtle">
          拖动分类左侧的手柄，可调整首页页签顺序。
        </p>
      </div>

      {selectedCategory ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 px-1">
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-base font-semibold text-fg">{selectedCategory.name}</h3>
              <p className="text-[11px] text-fg-subtle">
                {selectedCategory.groups.reduce((sum, group) => sum + group.links.length, 0)} 个网址
              </p>
            </div>
            <Switch
              checked={selectedCategory.visible}
              onCheckedChange={() => toggleCategory(selectedCategory.id)}
              aria-label="显示分类"
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex size-8 items-center justify-center rounded-full text-fg-subtle transition hover:bg-tile hover:text-fg"
                  aria-label="分类操作"
                >
                  <MoreHorizontal className="size-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onSelect={() =>
                    setRenamingCategory({ id: selectedCategory.id, name: selectedCategory.name })
                  }
                >
                  <Pencil className="size-3.5" />
                  重命名
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="text-red-500 focus:text-red-500"
                  onSelect={() =>
                    setDeletingCategory({ id: selectedCategory.id, name: selectedCategory.name })
                  }
                >
                  <Trash2 className="size-3.5" />
                  删除分类
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onLinkDragEnd}>
            <div className="space-y-0.5 rounded-2xl border border-[var(--line)] bg-[color-mix(in_srgb,var(--panel)_55%,transparent)] p-2.5">
              <SortableContext
                items={selectedLinks.map((link) => link.id)}
                strategy={verticalListSortingStrategy}
              >
                {selectedLinks.map((link) => (
                  <SortableLinkRow
                    key={link.id}
                    link={link}
                    onEdit={() => {
                      setEditingLink(link)
                      setLinkDialogOpen(true)
                    }}
                    onDelete={() => setDeletingLink(link)}
                    onToggle={() => toggleLink(link.id)}
                  />
                ))}
              </SortableContext>
              {selectedLinks.length === 0 ? (
                <div className="flex h-10 items-center justify-center text-[11px] text-fg-subtle">
                  这个分类还没有网址
                </div>
              ) : null}
            </div>
          </DndContext>

          <Button
            variant="secondary"
            size="sm"
            className="w-full"
            onClick={() => {
              setEditingLink(null)
              setLinkDialogOpen(true)
            }}
          >
            <Plus className="size-3.5" />
            添加网址
          </Button>
        </div>
      ) : null}

      <TextPromptDialog
        open={categoryDialog}
        onOpenChange={setCategoryDialog}
        title="新建分类"
        label="分类名称"
        placeholder="例如：收藏夹"
        confirmLabel="创建"
        onSubmit={(name) => {
          addCategory(name)
          toast.success('分类已创建')
        }}
      />

      <TextPromptDialog
        open={Boolean(renamingCategory)}
        onOpenChange={(open) => {
          if (!open) setRenamingCategory(null)
        }}
        title="重命名分类"
        label="分类名称"
        initialValue={renamingCategory?.name ?? ''}
        onSubmit={(name) => {
          if (renamingCategory) renameCategory(renamingCategory.id, name)
          setRenamingCategory(null)
        }}
      />

      <LinkFormDialog
        open={linkDialogOpen}
        onOpenChange={setLinkDialogOpen}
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
            updateLink(editingLink.id, data)
            const currentGroup = sites.categories
              .flatMap((category) => category.groups)
              .find((group) => group.links.some((link) => link.id === editingLink.id))
            if (currentGroup && currentGroup.id !== groupId) {
              const target = sites.categories
                .flatMap((category) => category.groups)
                .find((group) => group.id === groupId)
              moveLink(editingLink.id, groupId, target?.links.length ?? 0)
            }
          } else {
            addLink(groupId, data)
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingCategory)}
        onOpenChange={(open) => {
          if (!open) setDeletingCategory(null)
        }}
        title={`删除分类「${deletingCategory?.name ?? ''}」？`}
        description="分类下的所有分组与网址都会一并删除。"
        onConfirm={() => {
          if (deletingCategory) deleteCategory(deletingCategory.id)
          setDeletingCategory(null)
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingLink)}
        onOpenChange={(open) => {
          if (!open) setDeletingLink(null)
        }}
        title={`删除「${deletingLink?.title ?? ''}」？`}
        description="删除后无法撤销，可通过备份恢复。"
        onConfirm={() => {
          if (deletingLink) deleteLink(deletingLink.id)
          setDeletingLink(null)
        }}
      />

    </div>
  )
}
