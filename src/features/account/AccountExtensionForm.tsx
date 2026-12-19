import { useState } from 'react'
import { ExternalLink, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { localizedErrorMessage, useI18n } from '@/lib/i18n'
import { authorizeExtension } from '@/lib/platform/extension'
import { useAccount } from '@/store/account-store'

export function AccountExtensionForm() {
  const { connectExtension } = useAccount()
  const { t } = useI18n()
  const [busy, setBusy] = useState(false)

  async function authorize() {
    if (busy) return
    setBusy(true)
    try {
      const user = await authorizeExtension()
      await connectExtension(user)
      toast.success(t('account.extension.connected'))
    } catch (error) {
      toast.error(
        localizedErrorMessage(error, t('account.extension.fallbackError')),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4 rounded-2xl bg-tile p-4">
      <p className="text-sm leading-relaxed text-fg-muted">
        {t('account.extension.description')}
      </p>
      <Button className="w-full" onClick={() => void authorize()} disabled={busy}>
        {busy ? <Loader2 className="size-3.5 animate-spin" /> : <ExternalLink className="size-3.5" />}
        {t('account.extension.action')}
      </Button>
    </div>
  )
}
