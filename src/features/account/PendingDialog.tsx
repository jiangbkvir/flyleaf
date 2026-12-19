import { useState } from 'react'
import { CloudDownload, CloudUpload, Loader2, ShieldQuestion } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useI18n } from '@/lib/i18n'
import { useAccount } from '@/store/account-store'

export function PendingDialog() {
  const { pending, resolvePending } = useAccount()
  const { t, formatDateTime } = useI18n()
  const [busy, setBusy] = useState<'local' | 'cloud' | null>(null)
  const reason = pending?.reason ?? 'new-account'

  async function choose(choice: 'local' | 'cloud') {
    if (busy) return
    setBusy(choice)
    try {
      await resolvePending(choice)
    } finally {
      setBusy(null)
    }
  }

  return (
    <Dialog open={Boolean(pending)}>
      <DialogContent
        className="max-w-md"
        showClose={false}
        layer={95}
        onEscapeKeyDown={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
        aria-describedby="pending-description"
      >
        <div className="p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="accent-soft flex size-8 items-center justify-center rounded-[10px]">
                <ShieldQuestion className="size-4" />
              </span>
              {t(`account.pending.reasons.${reason}.title`)}
            </DialogTitle>
            <DialogDescription id="pending-description">
              {t(`account.pending.reasons.${reason}.description`)}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-5 space-y-2">
            {pending?.remote ? (
              <Button
                className="h-auto w-full justify-start gap-3 px-4 py-3 text-left"
                onClick={() => void choose('cloud')}
                disabled={Boolean(busy)}
              >
                {busy === 'cloud' ? (
                  <Loader2 className="size-4 shrink-0 animate-spin" />
                ) : (
                  <CloudDownload className="size-4 shrink-0" />
                )}
                <span className="flex flex-col items-start gap-0.5">
                  <span>{t('account.pending.loadCloud')}</span>
                  <span className="text-[10px] font-normal opacity-75">
                    {t('account.pending.remoteMeta', {
                      version: pending.remote.meta.version,
                      date: formatDateTime(pending.remote.meta.updatedAt, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      }),
                    })}
                  </span>
                </span>
              </Button>
            ) : (
              <Button
                className="h-auto w-full justify-start gap-3 px-4 py-3 text-left"
                onClick={() => void choose('cloud')}
                disabled={Boolean(busy)}
              >
                {busy === 'cloud' ? (
                  <Loader2 className="size-4 shrink-0 animate-spin" />
                ) : (
                  <CloudDownload className="size-4 shrink-0" />
                )}
                <span className="flex flex-col items-start gap-0.5">
                  <span>{t('account.pending.startDefault')}</span>
                  <span className="text-[10px] font-normal opacity-75">
                    {t('account.pending.defaultsHint')}
                  </span>
                </span>
              </Button>
            )}

            <Button
              variant="secondary"
              className="h-auto w-full justify-start gap-3 px-4 py-3 text-left"
              onClick={() => void choose('local')}
              disabled={Boolean(busy)}
            >
              {busy === 'local' ? (
                <Loader2 className="size-4 shrink-0 animate-spin" />
              ) : (
                <CloudUpload className="size-4 shrink-0" />
              )}
              <span className="flex flex-col items-start gap-0.5">
                <span>{t('account.pending.useLocal')}</span>
                <span className="text-[10px] font-normal text-fg-subtle">
                  {pending?.remote
                    ? t('account.pending.overwriteRemote')
                    : t('account.pending.syncLocal')}
                </span>
              </span>
            </Button>
          </div>

          <p className="mt-3 text-center text-[10px] leading-relaxed text-fg-subtle">
            {t('account.pending.footer')}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
