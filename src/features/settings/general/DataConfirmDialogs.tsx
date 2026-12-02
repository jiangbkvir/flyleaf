import { ConfirmDialog } from '@/components/ConfirmDialog'
import type { BackupFile } from '@/types'

export function DataConfirmDialogs({
  replaceTarget,
  currentCategoryCount,
  onReplaceOpenChange,
  onConfirmReplace,
  confirmReset,
  onResetOpenChange,
  onConfirmReset,
}: {
  replaceTarget: BackupFile | null
  currentCategoryCount: number
  onReplaceOpenChange: (open: boolean) => void
  onConfirmReplace: () => void
  confirmReset: boolean
  onResetOpenChange: (open: boolean) => void
  onConfirmReset: () => void
}) {
  return (
    <>
      <ConfirmDialog
        open={Boolean(replaceTarget)}
        onOpenChange={onReplaceOpenChange}
        title="覆盖导入会清空当前分类"
        description={`当前 ${currentCategoryCount} 个分类将被备份中的 ${
          replaceTarget?.sites.categories.length ?? 0
        } 个分类替换，此操作无法撤销。`}
        confirmLabel="确认覆盖"
        onConfirm={onConfirmReplace}
      />
      <ConfirmDialog
        open={confirmReset}
        onOpenChange={onResetOpenChange}
        title="恢复默认并清空数据？"
        description="所有自定义网址、搜索引擎、壁纸与设置都会被清除，页面将刷新。"
        confirmLabel="恢复默认"
        onConfirm={onConfirmReset}
      />
    </>
  )
}
