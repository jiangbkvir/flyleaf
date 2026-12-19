import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { useApp } from '@/store/app-store'
import { backupSchema } from '@/lib/storage/schema'
import { buildBackupArchive, parseBackupArchive } from '@/lib/storage/backup-archive'
import {
  mergeChromeImport,
  parseChromeBookmarksHtml,
} from '@/lib/model/bookmarks/chrome-bookmarks'
import { downloadJson, todayStamp } from '@/lib/utils'
import type { BackupFile, BookmarkCategory } from '@/types'

export interface BookmarkCategoryImport {
  categories: BookmarkCategory[]
  totalLinks: number
  topLevelFolders: string[]
}

export function useDataManagement() {
  const {
    settings,
    sites,
    engines,
    dataReady,
    createBackup,
    importBackup,
    applyBookmarksOnly,
    resetAll,
  } = useApp()
  const fileRef = useRef<HTMLInputElement>(null)
  const chromeFileRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<BackupFile | null>(null)
  const [chromePending, setChromePending] =
    useState<BookmarkCategoryImport | null>(null)
  const [replaceTarget, setReplaceTarget] = useState<BackupFile | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  function ensureDataReady() {
    if (dataReady) return true
    toast.info('本地数据正在加载，请稍候')
    return false
  }

  async function onFileChange(file: File | undefined) {
    if (!ensureDataReady()) return
    if (!file) return
    if (file.name.toLowerCase().endsWith('.zip')) {
      try {
        const buffer = await file.arrayBuffer()
        const { backup, warnings } = parseBackupArchive(new Uint8Array(buffer))
        setPending(backup)
        if (warnings.length > 0) {
          toast.warning(`备份已读取，但跳过了 ${warnings.length} 项损坏内容`)
        }
      } catch (reason) {
        toast.error(reason instanceof Error ? reason.message : '无法读取 ZIP 备份')
      }
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = backupSchema.safeParse(JSON.parse(String(reader.result)))
        if (!parsed.success) {
          toast.error('备份文件格式不正确')
          return
        }
        setPending(parsed.data as BackupFile)
      } catch {
        toast.error('无法读取备份文件')
      }
    }
    reader.readAsText(file)
  }

  function downloadZipBackup() {
    if (!ensureDataReady()) return
    const bytes = buildBackupArchive(createBackup())
    const buffer = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength,
    ) as ArrayBuffer
    const blob = new Blob([buffer], { type: 'application/zip' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `flyleaf-backup-${todayStamp()}.zip`
    anchor.click()
    URL.revokeObjectURL(url)
    toast.success('备份已导出')
  }

  function onChromeFileChange(file: File | undefined) {
    if (!ensureDataReady()) return
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const result = parseChromeBookmarksHtml(String(reader.result))
        if (result.categories.length === 0 || result.totalLinks === 0) {
          toast.error('未找到可导入的书签，请确认是 Chrome 导出的书签 HTML 文件')
          return
        }
        setChromePending({
          categories: result.categories,
          totalLinks: result.totalLinks,
          topLevelFolders: result.topLevelFolders,
        })
      } catch {
        toast.error('无法解析书签文件，请确认是 Chrome 导出的 HTML 格式')
      }
    }
    reader.readAsText(file)
  }

  function onChromeImport() {
    if (!ensureDataReady()) return
    if (!chromePending) return
    const result = mergeChromeImport(sites.categories, chromePending.categories)
    applyBookmarksOnly(result.categories)
    setChromePending(null)
    const summary = [
      result.addedCategories > 0 ? `新增 ${result.addedCategories} 个分类` : '',
      result.mergedCategories > 0 ? `合并 ${result.mergedCategories} 个同名分类` : '',
      `新增 ${result.addedLinks} 个网址`,
      result.skippedLinks > 0 ? `跳过 ${result.skippedLinks} 个重复网址` : '',
    ].filter(Boolean)
    toast.success(`Chrome 书签已导入：${summary.join('，')}`)
  }

  function mergePending() {
    if (!ensureDataReady()) return
    if (pending) importBackup(pending, 'merge')
    setPending(null)
    toast.success('已合并导入备份')
  }

  function requestReplacePending() {
    if (!ensureDataReady()) return
    if (pending) setReplaceTarget(pending)
    setPending(null)
  }

  function confirmReplacePending() {
    if (!ensureDataReady()) return
    if (replaceTarget) importBackup(replaceTarget, 'replace')
    setReplaceTarget(null)
    toast.success('已覆盖导入备份')
  }

  function downloadChromeJson() {
    if (!ensureDataReady()) return
    if (!chromePending) return
    downloadJson(`chrome-bookmarks-${todayStamp()}.json`, {
      app: 'flyleaf',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      settings,
      sites: { schemaVersion: 1, categories: chromePending.categories },
      engines,
    })
    toast.success('Chrome 书签 JSON 已导出')
  }

  return {
    sites,
    dataReady,
    fileRef,
    chromeFileRef,
    pending,
    setPending,
    chromePending,
    setChromePending,
    replaceTarget,
    setReplaceTarget,
    confirmReset,
    setConfirmReset,
    onFileChange,
    downloadZipBackup,
    onChromeFileChange,
    onChromeImport,
    mergePending,
    requestReplacePending,
    confirmReplacePending,
    downloadChromeJson,
    confirmResetData: () => {
      if (!ensureDataReady()) return
      void resetAll()
    },
  }
}
