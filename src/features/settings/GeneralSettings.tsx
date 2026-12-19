import { STATIC_MODE } from '@/lib/platform/runtime'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { AdminNotesEntry } from '@/features/admin-notes'
import { AboutSection } from './general/AboutSection'
import { AccountSection } from './general/AccountSection'
import { BackupImportDialog } from './general/BackupImportDialog'
import { ChromeImportDialog } from './general/ChromeImportDialog'
import { ClockSection } from './general/ClockSection'
import { DataConfirmDialogs } from './general/DataConfirmDialogs'
import { DataManagementSection } from './general/DataManagementSection'
import { SearchBehaviourSection } from './general/SearchBehaviourSection'
import { SixtyApiSection } from './general/SixtyApiSection'
import { useDataManagement } from './hooks/use-data-management'

export function GeneralSettings() {
  const data = useDataManagement()

  return (
    <div className="space-y-7">
      <SettingsSection
        title="交互与时钟"
        description="时钟显示、主页快捷全屏与搜索打开方式。"
      >
        <ClockSection />
        <SearchBehaviourSection />
      </SettingsSection>

      <SettingsSection title="内容与接口" description="60sAPI 接口相关配置。">
        <SixtyApiSection />
      </SettingsSection>

      <SettingsSection
        title="账户与数据"
        description="登录用于云同步与公开主页；未登录也能完整使用本地功能，备份与导入仍在本机完成。"
      >
        {STATIC_MODE ? null : <AccountSection />}

        <DataManagementSection
          disabled={!data.dataReady}
          fileRef={data.fileRef}
          chromeFileRef={data.chromeFileRef}
          onFileChange={data.onFileChange}
          onChromeFileChange={data.onChromeFileChange}
          onDownloadBackup={data.downloadZipBackup}
        />
      </SettingsSection>

      {STATIC_MODE ? null : <AdminNotesEntry />}
      <AboutSection
        onReset={() => data.setConfirmReset(true)}
        resetDisabled={!data.dataReady}
      />

      <BackupImportDialog
        pending={data.pending}
        siteCount={data.sites.categories.length}
        onOpenChange={(open) => {
          if (!open) data.setPending(null)
        }}
        onMerge={data.mergePending}
        onReplace={data.requestReplacePending}
      />

      <ChromeImportDialog
        pending={data.chromePending}
        onOpenChange={(open) => {
          if (!open) data.setChromePending(null)
        }}
        onImport={data.onChromeImport}
        onDownloadJson={data.downloadChromeJson}
      />

      <DataConfirmDialogs
        replaceTarget={data.replaceTarget}
        currentCategoryCount={data.sites.categories.length}
        onReplaceOpenChange={(open) => {
          if (!open) data.setReplaceTarget(null)
        }}
        onConfirmReplace={data.confirmReplacePending}
        confirmReset={data.confirmReset}
        onResetOpenChange={data.setConfirmReset}
        onConfirmReset={data.confirmResetData}
      />
    </div>
  )
}
