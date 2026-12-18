import type { RefObject } from 'react'
import { Bookmark, Download, HardDrive, Upload } from 'lucide-react'
import {
  SettingsActionRow,
  SettingsCard,
  SettingsNotice,
  SettingsRowList,
} from '@/components/settings/SettingsSection'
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
    <SettingsCard>
      <SettingsRowList>
        <SettingsActionRow
          icon={<Download />}
          label="导出备份"
          onClick={onDownloadBackup}
        />
        <SettingsActionRow
          icon={<Upload />}
          label="导入备份"
          onClick={() => fileRef.current?.click()}
        />
        <SettingsActionRow
          icon={<Bookmark />}
          label="导入 Chrome 书签"
          onClick={() => chromeFileRef.current?.click()}
        />
      </SettingsRowList>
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
      <div className="space-y-2 p-3.5">
        <SettingsNotice>
          {STATIC_MODE
            ? '设置、搜索引擎与网址只保存在当前浏览器，不需要登录。'
            : '设置、搜索引擎与网址保存在本机 localStorage；登录后才会额外同步到云端。'}
        </SettingsNotice>
        <SettingsNotice icon={<Bookmark className="size-3.5" />}>
          支持 Chrome 导出的书签 HTML：Chrome 菜单 → 书签和清单 → 导出书签。
          导入后文件夹会转换为分类与分组，只新增书签，不覆盖当前主题、搜索引擎和布局设置。
        </SettingsNotice>
        <SettingsNotice icon={<HardDrive className="size-3.5" />}>
          备份会按工具拆分卡片配置，某个文件损坏时只跳过对应卡片，并兼容导入旧版 JSON
          备份。备份包含设置、搜索引擎、全部网址、备忘录、待办与工具布局，不包含本机上传的图片/视频壁纸，导入后需重新选择。
        </SettingsNotice>
      </div>
    </SettingsCard>
  )
}
