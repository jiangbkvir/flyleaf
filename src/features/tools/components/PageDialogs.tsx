import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import type { ToolPageData } from '@/types'
import { pageLabel } from '../model/labels'

interface PageDialogsProps {
  pages: ToolPageData[]
  activePage: ToolPageData
  activeIndex: number
  renameOpen: boolean
  renameValue: string
  onRenameOpenChange: (open: boolean) => void
  onRenameValueChange: (value: string) => void
  onApplyRename: () => void
  clearOpen: boolean
  onClearOpenChange: (open: boolean) => void
  onClear: () => void
  deleteTarget: ToolPageData | null
  onDeleteTargetChange: (page: ToolPageData | null) => void
  onDelete: (pageId: string) => void
}

export function PageDialogs({
  pages,
  activePage,
  activeIndex,
  renameOpen,
  renameValue,
  onRenameOpenChange,
  onRenameValueChange,
  onApplyRename,
  clearOpen,
  onClearOpenChange,
  onClear,
  deleteTarget,
  onDeleteTargetChange,
  onDelete,
}: PageDialogsProps) {
  return (
    <>
      <ConfirmDialog
        open={clearOpen}
        onOpenChange={onClearOpenChange}
        title="清空当前页卡片？"
        description={`“${pageLabel(activePage, activeIndex)}”里的所有卡片都会被移除，其他工具页不受影响。`}
        confirmLabel="清空"
        onConfirm={onClear}
      />

      <Dialog open={renameOpen} onOpenChange={onRenameOpenChange}>
        <DialogContent className="max-w-sm p-5">
          <DialogHeader>
            <DialogTitle>重命名工具页</DialogTitle>
            <DialogDescription>
              留空将恢复默认名称“第 {activeIndex + 1} 页”。
            </DialogDescription>
          </DialogHeader>
          <Input
            autoFocus
            value={renameValue}
            maxLength={24}
            placeholder={pageLabel(activePage, activeIndex)}
            onChange={(event) => onRenameValueChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                onApplyRename()
              }
            }}
          />
          <DialogFooter className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => onRenameOpenChange(false)}>
              取消
            </Button>
            <Button onClick={onApplyRename}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) onDeleteTargetChange(null)
        }}
      >
        <DialogContent className="max-w-sm p-5">
          <DialogHeader>
            <DialogTitle>删除这个工具页？</DialogTitle>
            <DialogDescription>
              “{deleteTarget ? pageLabel(deleteTarget, pages.indexOf(deleteTarget)) : ''}
              ”里的卡片布局会一并删除，此操作无法撤销。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => onDeleteTargetChange(null)}>
              取消
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deleteTarget) onDelete(deleteTarget.id)
                onDeleteTargetChange(null)
              }}
            >
              删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
