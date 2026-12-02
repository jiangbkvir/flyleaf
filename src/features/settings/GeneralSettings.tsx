import { useRef, useState } from 'react'
import { Bookmark, Cloud, Download, HardDrive, Info, RotateCcw, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { SegmentedControl } from '@/components/SegmentedControl'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { SettingsRow, SettingsSection } from '@/components/settings/SettingsSection'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { DATE_FORMAT_OPTIONS, DEFAULT_DATE_FORMAT } from '@/config/clock'
import { SITE } from '@/config/site'
import { backupSchema } from '@/lib/schema'
import { buildBackupArchive, parseBackupArchive } from '@/lib/backup-archive'
import { DEFAULT_QUOTE_API } from '@/lib/quote'
import { downloadJson, todayStamp } from '@/lib/utils'
import { useApp } from '@/store/app-store'
import { useAccount } from '@/store/account-store'
import { STATIC_MODE } from '@/lib/runtime'
import { mergeChromeImport, parseChromeBookmarksHtml } from '@/lib/chrome-bookmarks'
import type {
  BackupFile,
  BookmarkCategory,
  ClockDateFormat,
  ClockTemplate,
} from '@/types'

interface BookmarkCategoryImport {
  categories: BookmarkCategory[]
  totalLinks: number
  topLevelFolders: string[]
}

export function GeneralSettings() {
  const {
    settings,
    sites,
    engines,
    updateClock,
    updateSearch,
    updateQuote,
    createBackup,
    importBackup,
    replaceAllData,
    resetAll,
  } = useApp()
  const { status, user, setAccountOpen } = useAccount()
  const { clock } = settings
  const fileRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<BackupFile | null>(null)
  const [chromePending, setChromePending] = useState<BookmarkCategoryImport | null>(null)
  const [replaceTarget, setReplaceTarget] = useState<BackupFile | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const chromeFileRef = useRef<HTMLInputElement>(null)

  async function onFileChange(file: File | undefined) {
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
    if (!chromePending) return
    const result = mergeChromeImport(sites.categories, chromePending.categories)
    replaceAllData({
      settings,
      sites: { schemaVersion: 1, categories: result.categories },
      engines,
    })
    setChromePending(null)
    const summary = [
      result.addedCategories > 0 ? `新增 ${result.addedCategories} 个分类` : '',
      result.mergedCategories > 0 ? `合并 ${result.mergedCategories} 个同名分类` : '',
      `新增 ${result.addedLinks} 个网址`,
      result.skippedLinks > 0 ? `跳过 ${result.skippedLinks} 个重复网址` : '',
    ].filter(Boolean)
    toast.success(`Chrome 书签已导入：${summary.join('，')}`)
  }

  return (
    <div className="space-y-7">
      <SettingsSection
        title="时钟与日期"
        description="显示在搜索框上方，日期格式与农历均可独立配置。"
      >
        <div className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] px-3">
          <SettingsRow label="显示时间">
            <Switch checked={clock.showTime} onCheckedChange={(checked) => updateClock({ showTime: checked })} />
          </SettingsRow>
          <SettingsRow label="时间卡片" description="为时钟与日期单独显示磨砂卡片背景。">
            <SegmentedControl<ClockTemplate>
              value={clock.template ?? 'card'}
              onChange={(value) => updateClock({ template: value })}
              options={[
                { value: 'card', label: '卡片' },
                { value: 'plain', label: '无卡片' },
              ]}
              className="w-32"
            />
          </SettingsRow>
          <SettingsRow label="显示日期">
            <Switch checked={clock.showDate} onCheckedChange={(checked) => updateClock({ showDate: checked })} />
          </SettingsRow>
          <SettingsRow label="日期格式" description="支持 YYYYMMDD 等常用写法。">
            <Select
              value={clock.dateFormat ?? DEFAULT_DATE_FORMAT}
              onValueChange={(value) =>
                updateClock({ dateFormat: value as ClockDateFormat })
              }
            >
              <SelectTrigger className="h-9 w-44 text-xs" aria-label="选择日期格式">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                {DATE_FORMAT_OPTIONS.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    title={option.example}
                  >
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </SettingsRow>
          <SettingsRow label="显示农历" description="在日期下方显示农历年月日。">
            <Switch
              checked={clock.showLunar !== false}
              onCheckedChange={(checked) => updateClock({ showLunar: checked })}
            />
          </SettingsRow>
          <SettingsRow label="显示星期">
            <Switch
              checked={clock.showWeekday}
              onCheckedChange={(checked) => updateClock({ showWeekday: checked })}
            />
          </SettingsRow>
          <SettingsRow label="显示秒">
            <Switch
              checked={clock.showSeconds}
              onCheckedChange={(checked) => updateClock({ showSeconds: checked })}
            />
          </SettingsRow>
          <SettingsRow label="12 小时制">
            <Switch checked={clock.hour12} onCheckedChange={(checked) => updateClock({ hour12: checked })} />
          </SettingsRow>
        </div>
      </SettingsSection>

      <SettingsSection title="搜索行为">
        <SettingsRow label="搜索框显示引擎名称" description="关闭后搜索框前只显示当前搜索引擎图标。">
          <Switch
            checked={settings.search.showEngineName === true}
            onCheckedChange={(checked) => updateSearch({ showEngineName: checked })}
          />
        </SettingsRow>
        <SettingsRow label="新标签页打开结果" description="关闭后在当前页跳转到搜索结果。">
          <Switch
            checked={settings.search.openInNewTab}
            onCheckedChange={(checked) => updateSearch({ openInNewTab: checked })}
          />
        </SettingsRow>
      </SettingsSection>

      <SettingsSection
        title="60sAPI"
        description="60sAPI 接口相关配置"
      >
        <div className="rounded-xl border border-[var(--line)] px-3 py-3">
          <p className="text-[13px] font-medium text-fg">60s API 地址</p>
          <p className="text-[11px] text-fg-subtle">
            默认为 api.diaomao.icu，可替换为自建 60s 实例地址。
            <a
              href="https://github.com/vikiboss/60s"
              target="_blank"
              rel="noreferrer noopener"
              className="ml-1 text-accent hover:underline"
            >
              开源项目地址
            </a>
          </p>
          <Input
            key={settings.quote?.api ?? DEFAULT_QUOTE_API}
            defaultValue={settings.quote?.api ?? DEFAULT_QUOTE_API}
            placeholder={DEFAULT_QUOTE_API}
            spellCheck={false}
            className="mt-2"
            onBlur={(event) => updateQuote({ api: event.target.value })}
          />
        </div>
        <div className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] px-3">
          <SettingsRow
            label="搜索框显示每日一言"
            description="关闭后搜索框恢复显示默认提示语。"
          >
            <Switch
              checked={settings.quote?.showInSearch !== false}
              onCheckedChange={(checked) => updateQuote({ showInSearch: checked })}
            />
          </SettingsRow>
        </div>
      </SettingsSection>

      {STATIC_MODE ? null : (
        <SettingsSection
          title="账户与云端"
          description="登录只用于多设备同步与公开主页；不登录也能完整使用本地全部功能。"
        >
          <div className="flex items-center gap-3 rounded-xl border border-[var(--line)] px-3 py-3">
            <span className="accent-soft flex size-9 shrink-0 items-center justify-center rounded-[11px]">
              <Cloud className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-medium text-fg">
                {status === 'authed' && user ? user.displayName : '本机模式'}
              </p>
              <p className="truncate text-[10px] text-fg-subtle">
                {status === 'authed' && user
                  ? user.email
                  : '数据只保存在当前浏览器，无需注册即可使用'}
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setAccountOpen(true)}
            >
              {status === 'authed' ? '管理云端' : '登录 / 注册'}
            </Button>
          </div>
        </SettingsSection>
      )}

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
            onClick={downloadZipBackup}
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

      <SettingsSection title="关于">
        <div className="space-y-2 rounded-xl border border-[var(--line)] px-3 py-3 text-[11px] leading-relaxed text-fg-muted">
          <p className="flex items-center gap-1.5 text-[12px] font-medium text-fg">
            <Info className="size-3.5" />
            {SITE.name} {SITE.latin} · v{SITE.version}
          </p>
          <p>{SITE.description}</p>
          <p className="text-fg-subtle">
            {STATIC_MODE
              ? '当前为静态版本，数据只保存在本机浏览器，不会上传到任何服务器。'
              : '本地优先。未登录时数据不会上传；登录后才会同步到你的 Cloudflare 账户。'}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-full text-red-500 hover:text-red-500"
          onClick={() => setConfirmReset(true)}
        >
          <RotateCcw className="size-3.5" />
          恢复默认设置与数据
        </Button>
      </SettingsSection>

      <Dialog
        open={Boolean(pending)}
        onOpenChange={(open) => {
          if (!open) setPending(null)
        }}
      >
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
            {pending && pending.sites.categories.length < sites.categories.length ? (
              <p className="mt-2 font-medium text-amber-500">
                当前有 {sites.categories.length} 个分类，这个备份只有{' '}
                {pending.sites.categories.length} 个。覆盖后当前分类会消失，建议使用合并导入。
              </p>
            ) : null}
          </div>
          <div className="mt-5 flex flex-col gap-2">
            <Button
              size="sm"
              onClick={() => {
                if (pending) importBackup(pending, 'merge')
                setPending(null)
                toast.success('已合并导入备份')
              }}
            >
              合并导入（推荐）
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-red-500 hover:text-red-500"
              onClick={() => {
                if (pending) setReplaceTarget(pending)
                setPending(null)
              }}
            >
              覆盖导入
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setPending(null)}>
              取消
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(chromePending)}
        onOpenChange={(open) => {
          if (!open) setChromePending(null)
        }}
      >
        <DialogContent className="max-w-md p-6" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>导入 Chrome 书签</DialogTitle>
            <DialogDescription>
              已解析 {chromePending?.categories.length ?? 0} 个分类、
              {chromePending?.totalLinks ?? 0} 个网址。同名分类会自动合并，重复网址会跳过。
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 max-h-64 space-y-1.5 overflow-y-auto pr-1">
            {chromePending?.categories.map((category) => {
              const linkCount = category.groups.reduce(
                (total, group) => total + group.links.length,
                0,
              )
              return (
                <div
                  key={category.id}
                  className="flex items-center justify-between gap-3 rounded-lg bg-tile px-3 py-2"
                >
                  <span className="truncate text-[12px] text-fg">{category.name}</span>
                  <span className="shrink-0 text-[11px] text-fg-subtle">
                    {category.groups.length} 组 · {linkCount} 个
                  </span>
                </div>
              )
            })}
          </div>
          <div className="mt-5 flex flex-col gap-2">
            <Button size="sm" onClick={onChromeImport}>
              合并导入（推荐）
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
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
              }}
            >
              <Download className="size-3.5" />
              下载解析后的 JSON
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setChromePending(null)}>
              取消
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(replaceTarget)}
        onOpenChange={(open) => {
          if (!open) setReplaceTarget(null)
        }}
        title="覆盖导入会清空当前分类"
        description={`当前 ${sites.categories.length} 个分类将被备份中的 ${
          replaceTarget?.sites.categories.length ?? 0
        } 个分类替换，此操作无法撤销。`}
        confirmLabel="确认覆盖"
        onConfirm={() => {
          if (replaceTarget) importBackup(replaceTarget, 'replace')
          setReplaceTarget(null)
          toast.success('已覆盖导入备份')
        }}
      />

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="恢复默认并清空数据？"
        description="所有自定义网址、搜索引擎、壁纸与设置都会被清除，页面将刷新。"
        confirmLabel="恢复默认"
        onConfirm={() => {
          void resetAll()
        }}
      />
    </div>
  )
}
