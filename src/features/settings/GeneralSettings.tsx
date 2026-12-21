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
import { LanguageSettings } from './general/LanguageSettings'
import { useI18n } from '@/lib/i18n'
import { ShortcutSettingsSection } from './general/ShortcutSettingsSection'

export function GeneralSettings() {
  const data = useDataManagement()
  const { t } = useI18n()

  return (
    <div className="space-y-7">
      <LanguageSettings />
      <ShortcutSettingsSection />
      <SettingsSection
        title={t('settingsPanels.interaction')}
        description={t('settingsPanels.interactionDescription')}
      >
        <ClockSection />
        <SearchBehaviourSection />
      </SettingsSection>

      <SettingsSection title={t('settingsPanels.contentApi')} description={t('settingsPanels.contentApiDescription')}>
        <SixtyApiSection />
      </SettingsSection>

      <SettingsSection
        title={t('settingsPanels.accountData')}
        description={t('settingsPanels.accountDataDescription')}
      >
        {STATIC_MODE ? null : <AccountSection />}

        <DataManagementSection
          disabled={!data.dataReady}
          fileRef={data.fileRef}
          chromeFileRef={data.chromeFileRef}
          onFileChange={data.onFileChange}
          onChromeFileChange={data.onChromeFileChange}
          onBrowserBookmarks={() => {
            void data.onBrowserBookmarks()
          }}
          browserBookmarksLoading={data.browserBookmarksLoading}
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
        selectedIds={data.selectedBookmarkIds}
        onSelectionChange={data.setSelectedBookmarkIds}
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
