import { useEffect, useState } from 'react'
import { LazyBoundary } from '@/components/async/LazyBoundary'
import { useAccount } from '@/store/account-store'
import { AccountDialog, PendingDialog, preloadPendingDialog } from './lazy'

export function AccountDialogs() {
  const { accountOpen, pending, setAccountOpen } = useAccount()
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
          label="账户面板"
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
          label="同步选择"
          variant="dialog"
          resetKey={pending?.reason ?? 'pending'}
        >
          <PendingDialog />
        </LazyBoundary>
      ) : null}
    </>
  )
}
