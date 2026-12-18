import { useState } from 'react'
import { ExternalLink, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { authorizeExtension } from '@/lib/platform/extension'
import { useAccount } from '@/store/account-store'

export function AccountExtensionForm() {
  const { connectExtension } = useAccount()
  const [busy, setBusy] = useState(false)

  async function authorize() {
    if (busy) return
    setBusy(true)
    try {
      const user = await authorizeExtension()
      await connectExtension(user)
      toast.success('扩展已连接账户')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '授权失败，请稍后重试')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4 rounded-2xl bg-tile p-4">
      <p className="text-sm leading-relaxed text-fg-muted">
        登录和注册会在扉页网站完成。扩展只通过授权令牌同步你的数据，不读取浏览历史。
      </p>
      <Button className="w-full" onClick={() => void authorize()} disabled={busy}>
        {busy ? <Loader2 className="size-3.5 animate-spin" /> : <ExternalLink className="size-3.5" />}
        在扉页网站登录并授权
      </Button>
    </div>
  )
}
