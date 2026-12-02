import { STATIC_MODE } from '@/lib/platform/runtime'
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
      <ClockSection />
      <SearchBehaviourSection />
      <SixtyApiSection />
      {STATIC_MODE ? null : <AccountSection />}

      <DataManagementSection
        fileRef={data.fileRef}
        chromeFileRef={data.chromeFileRef}
        onFileChange={data.onFileChange}
        onChromeFileChange={data.onChromeFileChange}
        onDownloadBackup={data.downloadZipBackup}
      />

      <AboutSection onReset={() => data.setConfirmReset(true)} />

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
