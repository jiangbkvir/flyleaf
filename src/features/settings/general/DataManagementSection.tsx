import type { RefObject } from 'react'
import { Bookmark, Download, HardDrive, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { STATIC_MODE } from '@/lib/platform/runtime'

interface DataManagementSectionProps {
  fileRef: RefObject<HTMLInputElement | null>
  chromeFileRef: RefObject<HTMLInputElement | null>
  onFileChange: (file: File | undefined) => void
  onChromeFileChange: (file: File | undefined) => void
  onDownloadBackup: () => void
}

export function DataManagementSection({
  fileRef,
  chromeFileRef,
  onFileChange,
  onChromeFileChange,
  onDownloadBackup,
}: DataManagementSectionProps) {
  return (
    <SettingsSection
      title="数据管理"
      description={
        STATIC_MODE
          ? '设置、搜索引擎与网址只保存在当前浏览器，不需要登录。'
          : '设置、搜索引擎与网址保存在本机 localStorage；登录后才会额外同步到云端。'
      }
    >
      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="secondary"
          size="sm"
          className="col-span-2"
          onClick={onDownloadBackup}
        >
          <Download className="size-3.5" />
          导出备份
        </Button>
        <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
          <Upload className="size-3.5" />
          导入备份
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => chromeFileRef.current?.click()}
        >
          <Bookmark className="size-3.5" />
          导入 Chrome 书签
        </Button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="application/zip,.zip,application/json,.json"
        className="hidden"
        onChange={(event) => {
          void onFileChange(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      <input
        ref={chromeFileRef}
        type="file"
        accept=".html,text/html"
        className="hidden"
        onChange={(event) => {
          onChromeFileChange(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      <div className="flex items-start gap-2 rounded-xl bg-tile px-3 py-2.5 text-[11px] leading-relaxed text-fg-muted">
        <Bookmark className="mt-0.5 size-3.5 shrink-0" />
        <span>
          支持 Chrome 导出的书签 HTML：Chrome 菜单 → 书签和清单 → 导出书签。
          导入后文件夹会转换为分类与分组，只新增书签，不覆盖当前主题、搜索引擎和布局设置。
        </span>
      </div>
      <div className="flex items-start gap-2 rounded-xl bg-tile px-3 py-2.5 text-[11px] leading-relaxed text-fg-muted">
        <HardDrive className="mt-0.5 size-3.5 shrink-0" />
        备份会按工具拆分卡片配置，某个文件损坏时只跳过对应卡片，并兼容导入旧版 JSON
        备份。备份包含设置、搜索引擎、全部网址、备忘录、待办与工具布局，不包含本机上传的图片/视频壁纸，导入后需重新选择。
      </div>
    </SettingsSection>
  )
}
