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
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { MoreHorizontal, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Switch } from '@/components/ui/switch'
import { SEED_SITES } from '@/config/seed-sites'
import { SiteLinkDialog } from './site/SiteLinkDialog'
import { SiteManageDialogs } from './site/SiteManageDialogs'
import { SortableCategoryRow } from './site/SortableCategoryRow'
import { SortableLinkRow } from './site/SortableLinkRow'
import { useApp } from '@/store/app-store'
import type { BookmarkGroup, LinkItem } from '@/types'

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
          toast.success('分类已创建')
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
