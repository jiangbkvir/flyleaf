import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { BackupFile } from '@/types'

export function BackupImportDialog({
  pending,
  siteCount,
  onOpenChange,
  onMerge,
  onReplace,
}: {
  pending: BackupFile | null
  siteCount: number
  onOpenChange: (open: boolean) => void
  onMerge: () => void
  onReplace: () => void
}) {
  return (
    <Dialog open={Boolean(pending)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm p-6" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>导入备份</DialogTitle>
          <DialogDescription>
            备份包含 {pending?.sites.categories.length ?? 0} 个分类、
            {pending?.engines.length ?? 0} 个搜索引擎、
            {pending?.tools?.pages.length ?? 0} 个工具页、
            {Object.keys(pending?.tools?.cards ?? {}).length} 份卡片配置，导出于{' '}
            {pending ? new Date(pending.exportedAt).toLocaleString('zh-CN') : ''}。
          </DialogDescription>
        </DialogHeader>
        <div className="mt-5 rounded-xl bg-tile px-3 py-2.5 text-[11px] leading-relaxed text-fg-muted">
          <p>
            覆盖导入会替换当前全部设置与数据；合并导入会补充分类、引擎和工具页，
            已存在的卡片配置以当前数据为准。
          </p>
          {pending && pending.sites.categories.length < siteCount ? (
            <p className="mt-2 font-medium text-amber-500">
              当前有 {siteCount} 个分类，这个备份只有{' '}
              {pending.sites.categories.length} 个。覆盖后当前分类会消失，建议使用合并导入。
            </p>
          ) : null}
        </div>
        <div className="mt-5 flex flex-col gap-2">
          <Button size="sm" onClick={onMerge}>
            合并导入（推荐）
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-red-500 hover:text-red-500"
            onClick={onReplace}
          >
            覆盖导入
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            取消
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
