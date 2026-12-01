import { useRef, useState } from 'react'
import { Cloud, Download, HardDrive, Info, RotateCcw, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { SegmentedControl } from '@/components/SegmentedControl'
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
import { downloadJson, todayStamp } from '@/lib/utils'
import { useApp } from '@/store/app-store'
import { useAccount } from '@/store/account-store'
import { STATIC_MODE } from '@/lib/runtime'
import type { BackupFile, ClockDateFormat, ClockTemplate } from '@/types'

export function GeneralSettings() {
  const {
    settings,
    sites,
    updateClock,
    updateSearch,
    createBackup,
    importBackup,
    resetAll,
  } = useApp()
  const { status, user, setAccountOpen } = useAccount()
  const { clock } = settings
  const fileRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<BackupFile | null>(null)
  const [replaceTarget, setReplaceTarget] = useState<BackupFile | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  function onFileChange(file: File | undefined) {
    if (!file) return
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
            onClick={() => {
              downloadJson(`flyleaf-backup-${todayStamp()}.json`, createBackup())
              toast.success('备份已导出')
            }}
          >
            <Download className="size-3.5" />
            导出备份
          </Button>
          <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
            <Upload className="size-3.5" />
            导入备份
          </Button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(event) => {
            onFileChange(event.target.files?.[0])
            event.target.value = ''
          }}
        />
        <div className="flex items-start gap-2 rounded-xl bg-tile px-3 py-2.5 text-[11px] leading-relaxed text-fg-muted">
          <HardDrive className="mt-0.5 size-3.5 shrink-0" />
          导入的 JSON 包含设置、搜索引擎与全部网址，不包含本机上传的图片/视频壁纸，导入后需重新选择。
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
              {pending?.engines.length ?? 0} 个搜索引擎，导出于{' '}
              {pending ? new Date(pending.exportedAt).toLocaleString('zh-CN') : ''}。
            </DialogDescription>
          </DialogHeader>
          <div className="mt-5 rounded-xl bg-tile px-3 py-2.5 text-[11px] leading-relaxed text-fg-muted">
            <p>覆盖导入会替换当前全部设置与数据；合并导入只补充当前不存在的分类与引擎。</p>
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
