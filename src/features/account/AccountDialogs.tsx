import { useEffect, useState } from 'react'
import { LazyBoundary } from '@/components/async/LazyBoundary'
import { useI18n } from '@/lib/i18n'
import { useAccount } from '@/store/account-store'
import { AccountDialog, PendingDialog, preloadPendingDialog } from './lazy'

export function AccountDialogs() {
  const { accountOpen, pending, setAccountOpen } = useAccount()
  const { t } = useI18n()
  const [accountMounted, setAccountMounted] = useState(false)
  const [pendingMounted, setPendingMounted] = useState(false)

  useEffect(() => {
    if (accountOpen) setAccountMounted(true)
  }, [accountOpen])

  useEffect(() => {
    if (!pending) return
    setPendingMounted(true)
    void preloadPendingDialog()
  }, [pending])

  return (
    <>
      {accountMounted || accountOpen ? (
        <LazyBoundary
          label={t('account.lazy.panel')}
          variant="dialog"
          resetKey={accountOpen}
          onClose={() => {
            setAccountOpen(false)
            setAccountMounted(false)
          }}
        >
          <AccountDialog />
        </LazyBoundary>
      ) : null}
      {pendingMounted || pending ? (
        <LazyBoundary
          label={t('account.lazy.pending')}
          variant="dialog"
          resetKey={pending?.reason ?? 'pending'}
        >
          <PendingDialog />
        </LazyBoundary>
      ) : null}
    </>
  )
}
