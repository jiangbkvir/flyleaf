import type { RefObject } from 'react'
import { Bookmark, Download, HardDrive, Upload } from 'lucide-react'
import {
  SettingsActionRow,
  SettingsCard,
  SettingsNotice,
  SettingsRowList,
} from '@/components/settings/SettingsSection'
import { useI18n } from '@/lib/i18n'
import { STATIC_MODE } from '@/lib/platform/runtime'

interface DataManagementSectionProps {
  disabled?: boolean
  fileRef: RefObject<HTMLInputElement | null>
  chromeFileRef: RefObject<HTMLInputElement | null>
  onFileChange: (file: File | undefined) => void
  onChromeFileChange: (file: File | undefined) => void
  onDownloadBackup: () => void
}

export function DataManagementSection({
  disabled = false,
  fileRef,
  chromeFileRef,
  onFileChange,
  onChromeFileChange,
  onDownloadBackup,
}: DataManagementSectionProps) {
  const { t } = useI18n()

  return (
    <SettingsCard>
      <SettingsRowList>
        <SettingsActionRow
          icon={<Download />}
          label={t('settingsData.exportBackup')}
          disabled={disabled}
          onClick={onDownloadBackup}
        />
        <SettingsActionRow
          icon={<Upload />}
          label={t('settingsData.importBackup')}
          disabled={disabled}
          onClick={() => fileRef.current?.click()}
        />
        <SettingsActionRow
          icon={<Bookmark />}
          label={t('settingsData.importChrome')}
          disabled={disabled}
          onClick={() => chromeFileRef.current?.click()}
        />
      </SettingsRowList>
      <input
        ref={fileRef}
        type="file"
        accept="application/zip,.zip,application/json,.json"
        className="hidden"
        disabled={disabled}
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
        disabled={disabled}
        onChange={(event) => {
          onChromeFileChange(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      <div className="space-y-2 p-3.5">
        <SettingsNotice>
          {STATIC_MODE
            ? t('settingsData.storageStatic')
            : t('settingsData.storageCloud')}
        </SettingsNotice>
        <SettingsNotice icon={<Bookmark className="size-3.5" />}>
          {t('settingsData.chromeHelp')}
        </SettingsNotice>
        <SettingsNotice icon={<HardDrive className="size-3.5" />}>
          {t('settingsData.backupHelp')}
        </SettingsNotice>
      </div>
    </SettingsCard>
  )
}
