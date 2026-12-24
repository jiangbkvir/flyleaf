import { useRef, useState } from 'react'
import { ImagePlus, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import {
  SettingsActionRow,
  SettingsCard,
  SettingsRowList,
  SettingsSection,
} from '@/components/settings/SettingsSection'
import { useApp } from '@/store/app-store'
import { useI18n } from '@/lib/i18n'
import { deleteMedia, saveMedia } from '@/lib/storage/media-store'
import {
  FaviconImageError,
  faviconLocalizedError,
  faviconMediaId,
  normalizeFaviconFile,
} from '@/lib/model/favicon/favicon-media'

export function FaviconSettingsSection() {
  const { settings, updateAppearance } = useApp()
  const { t } = useI18n()
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const mediaId = faviconMediaId(settings)

  async function handleFile(file: File) {
    setBusy(true)
    let savedId: string | null = null
    try {
      const record = await normalizeFaviconFile(file)
      await saveMedia(record)
      savedId = record.id
      if (mediaId && mediaId !== record.id) {
        await deleteMedia(mediaId).catch(() => undefined)
      }
      updateAppearance({ favicon: { mediaId: record.id } })
      toast.success(t('settingsPanels.faviconUploaded'))
    } catch (error) {
      if (savedId) await deleteMedia(savedId).catch(() => undefined)
      if (error instanceof FaviconImageError) {
        toast.error(t(error.message as never))
      } else {
        toast.error(faviconLocalizedError(error))
      }
    } finally {
      setBusy(false)
    }
  }

  async function handleReset() {
    if (!mediaId) return
    setBusy(true)
    const previous = mediaId
    updateAppearance({ favicon: {} })
    await deleteMedia(previous).catch(() => undefined)
    setBusy(false)
    toast.success(t('settingsPanels.faviconReset'))
  }

  return (
    <SettingsSection
      title={t('settingsPanels.favicon')}
      description={t('settingsPanels.faviconDescription')}
    >
      <SettingsCard>
        <SettingsRowList>
          <SettingsActionRow
            icon={<ImagePlus />}
            label={t('settingsPanels.faviconUpload')}
            description={t('settingsPanels.faviconHint')}
            aria-label={t('settingsPanels.faviconUpload')}
            onClick={() => inputRef.current?.click()}
            disabled={busy}
          />
          <SettingsActionRow
            icon={<RotateCcw />}
            label={t('settingsPanels.faviconResetAction')}
            description={t('settingsPanels.faviconResetDescription')}
            aria-label={t('settingsPanels.faviconResetAction')}
            onClick={() => void handleReset()}
            disabled={busy || !mediaId}
          />
        </SettingsRowList>
      </SettingsCard>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        className="hidden"
        aria-label={t('settingsPanels.faviconUpload')}
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void handleFile(file)
          event.target.value = ''
        }}
      />
    </SettingsSection>
  )
}
