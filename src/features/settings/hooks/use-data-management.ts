import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { useApp } from '@/store/app-store'
import { backupSchema } from '@/lib/storage/schema'
import { buildBackupArchive, parseBackupArchive } from '@/lib/storage/backup-archive'
import {
  filterBookmarkImport,
  parseBrowserBookmarkTree,
  mergeChromeImport,
  parseChromeBookmarksHtml,
} from '@/lib/model/bookmarks/chrome-bookmarks'
import { allBookmarkImportLinkIds } from '@/lib/model/bookmarks/bookmark-import-selection'
import { readBrowserBookmarks } from '@/lib/platform/extension-bookmarks'
import { downloadJson, todayStamp } from '@/lib/utils'
import { localizedErrorMessage, useI18n } from '@/lib/i18n'
import type {
  MessageCatalog,
  MessageKey,
  MessageTranslator,
} from '@/lib/i18n'
import type { BackupFile, BookmarkCategory } from '@/types'

export interface BookmarkCategoryImport {
  categories: BookmarkCategory[]
  totalLinks: number
  topLevelFolders: string[]
}

export function useDataManagement() {
  const { t, formatList } = useI18n()
  const translate: MessageTranslator = (key, params) =>
    t(key as MessageKey<MessageCatalog>, params)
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
  const [chromePending, setChromePendingState] =
    useState<BookmarkCategoryImport | null>(null)
  const [selectedBookmarkIds, setSelectedBookmarkIds] = useState<Set<string>>(
    () => new Set(),
  )
  const [browserBookmarksLoading, setBrowserBookmarksLoading] = useState(false)
  const [replaceTarget, setReplaceTarget] = useState<BackupFile | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  function setChromePending(next: BookmarkCategoryImport | null) {
    setChromePendingState(next)
    setSelectedBookmarkIds(
      next ? allBookmarkImportLinkIds(next.categories) : new Set(),
    )
  }

  function ensureDataReady() {
    if (dataReady) return true
    toast.info(t('settingsData.loading'))
    return false
  }

  async function onFileChange(file: File | undefined) {
    if (!ensureDataReady()) return
    if (!file) return
    if (file.name.toLowerCase().endsWith('.zip')) {
      try {
        const buffer = await file.arrayBuffer()
        const { backup, warnings } = parseBackupArchive(
          new Uint8Array(buffer),
          translate,
        )
        setPending(backup)
        if (warnings.length > 0) {
          toast.warning(t('settingsData.warning', { count: warnings.length }))
        }
      } catch (reason) {
        toast.error(
          localizedErrorMessage(reason, t('settingsData.unreadableZip')),
        )
      }
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = backupSchema.safeParse(JSON.parse(String(reader.result)))
        if (!parsed.success) {
          toast.error(t('settingsData.invalidBackup'))
          return
        }
        setPending(parsed.data as BackupFile)
      } catch {
        toast.error(t('settingsData.unreadableBackup'))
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
    toast.success(t('settingsData.backupExported'))
  }

  function onChromeFileChange(file: File | undefined) {
    if (!ensureDataReady()) return
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const result = parseChromeBookmarksHtml(String(reader.result), translate)
        if (result.categories.length === 0 || result.totalLinks === 0) {
          toast.error(t('settingsData.noChromeBookmarks'))
          return
        }
        setChromePending({
          categories: result.categories,
          totalLinks: result.totalLinks,
          topLevelFolders: result.topLevelFolders,
        })
      } catch {
        toast.error(t('settingsData.parseChromeFailed'))
      }
    }
    reader.readAsText(file)
  }

  async function onBrowserBookmarks() {
    if (!ensureDataReady() || browserBookmarksLoading) return
    setBrowserBookmarksLoading(true)
    try {
      const folders = await readBrowserBookmarks(translate)
      const result = parseBrowserBookmarkTree(folders, translate)
      if (result.categories.length === 0 || result.totalLinks === 0) {
        toast.error(t('settingsData.noBrowserBookmarks'))
        return
      }
      setChromePending({
        categories: result.categories,
        totalLinks: result.totalLinks,
        topLevelFolders: result.topLevelFolders,
      })
    } catch (reason) {
      toast.error(
        localizedErrorMessage(reason, t('settingsData.bookmarkReadFailed')),
      )
    } finally {
      setBrowserBookmarksLoading(false)
    }
  }

  function onChromeImport() {
    if (!ensureDataReady()) return
    if (!chromePending) return
    const selectedCategories = filterBookmarkImport(
      chromePending.categories,
      selectedBookmarkIds,
    )
    if (selectedCategories.length === 0) return
    const result = mergeChromeImport(sites.categories, selectedCategories)
    applyBookmarksOnly(result.categories)
    setChromePending(null)
    const summary = [
      result.addedCategories > 0
        ? t('settingsData.addedCategories', { count: result.addedCategories })
        : '',
      result.mergedCategories > 0
        ? t('settingsData.mergedCategories', { count: result.mergedCategories })
        : '',
      t('settingsData.addedLinks', { count: result.addedLinks }),
      result.skippedLinks > 0
        ? t('settingsData.skippedLinks', { count: result.skippedLinks })
        : '',
    ].filter(Boolean)
    toast.success(
      t('settingsData.chromeImported', {
        summary: formatList(summary, { type: 'unit' }),
      }),
    )
  }

  function mergePending() {
    if (!ensureDataReady()) return
    if (pending) importBackup(pending, 'merge')
    setPending(null)
    toast.success(t('settingsData.mergeImported'))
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
    toast.success(t('settingsData.replaceImported'))
  }

  function downloadChromeJson() {
    if (!ensureDataReady()) return
    if (!chromePending) return
    const selectedCategories = filterBookmarkImport(
      chromePending.categories,
      selectedBookmarkIds,
    )
    if (selectedCategories.length === 0) return
    downloadJson(`chrome-bookmarks-${todayStamp()}.json`, {
      app: 'flyleaf',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      settings,
      sites: { schemaVersion: 1, categories: selectedCategories },
      engines,
    })
    toast.success(t('settingsData.chromeJsonExported'))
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
    selectedBookmarkIds,
    setSelectedBookmarkIds,
    browserBookmarksLoading,
    replaceTarget,
    setReplaceTarget,
    confirmReset,
    setConfirmReset,
    onFileChange,
    downloadZipBackup,
    onChromeFileChange,
    onBrowserBookmarks,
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
