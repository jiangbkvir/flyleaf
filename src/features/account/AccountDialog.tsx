import { Cloud } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useI18n } from '@/lib/i18n'
import { IS_EXTENSION_BUILD } from '@/lib/platform/runtime'
import { useAccount } from '@/store/account-store'
import { AccountAuthForm } from './AccountAuthForm'
import { AccountExtensionForm } from './AccountExtensionForm'
import { AccountSignedInPanel } from './AccountSignedInPanel'

export function AccountDialog() {
  const { status, accountOpen, setAccountOpen } = useAccount()
  const { t } = useI18n()

  return (
    <Dialog open={accountOpen} onOpenChange={setAccountOpen}>
      <DialogContent className="max-w-lg" showClose layer={80}>
        <div className="max-h-[88svh] overflow-y-auto p-6">
          <DialogHeader className="pr-8">
            <DialogTitle className="flex items-center gap-2">
              <span className="accent-soft flex size-8 items-center justify-center rounded-[10px]">
                <Cloud className="size-4" />
              </span>
              {t('account.dialog.title')}
            </DialogTitle>
            <DialogDescription>
              {status === 'authed'
                ? t('account.dialog.descriptionAuthed')
                : t('account.dialog.descriptionAnon')}
            </DialogDescription>
          </DialogHeader>
          <div className="mt-5">
            {status === 'authed' ? (
              <AccountSignedInPanel />
            ) : IS_EXTENSION_BUILD ? (
              <AccountExtensionForm />
            ) : (
              <AccountAuthForm />
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
