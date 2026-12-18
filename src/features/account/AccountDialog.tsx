import { Cloud } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { IS_EXTENSION_BUILD } from '@/lib/platform/runtime'
import { useAccount } from '@/store/account-store'
import { AccountAuthForm } from './AccountAuthForm'
import { AccountExtensionForm } from './AccountExtensionForm'
import { AccountSignedInPanel } from './AccountSignedInPanel'

export function AccountDialog() {
  const { status, accountOpen, setAccountOpen } = useAccount()

  return (
    <Dialog open={accountOpen} onOpenChange={setAccountOpen}>
      <DialogContent className="max-w-lg" showClose layer={80}>
        <div className="max-h-[88svh] overflow-y-auto p-6">
          <DialogHeader className="pr-8">
            <DialogTitle className="flex items-center gap-2">
              <span className="accent-soft flex size-8 items-center justify-center rounded-[10px]">
                <Cloud className="size-4" />
              </span>
              账户与云端
            </DialogTitle>
            <DialogDescription>
              {status === 'authed'
                ? '管理多设备同步、公开主页与上传的媒体文件。'
                : '无需登录即可使用全部本地功能；登录只用于同步与分享。'}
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
