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
import { useAccount } from '@/store/account-store'

const COPY = {
  'new-account': {
    title: '选择起始数据',
    description: '新账户还没有云端主页。你可以把当前浏览器里的设置与网址带过去，或从默认主页开始。',
  },
  'first-login': {
    title: '发现云端主页',
    description: '这个账户已经有云端数据。请选择要保留的版本，避免无意中覆盖。',
  },
  'remote-newer': {
    title: '云端有新版本',
    description: '另一台设备更新了云端主页。载入云端会替换本机数据，使用本机则会覆盖云端。',
  },
  conflict: {
    title: '检测到同步冲突',
    description: '本机与云端都发生了变化。请选择要保留的版本，再继续自动同步。',
  },
} as const

export function PendingDialog() {
  const { pending, resolvePending } = useAccount()
  const [busy, setBusy] = useState<'local' | 'cloud' | null>(null)
  const copy = pending ? COPY[pending.reason] : COPY['new-account']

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
              {copy.title}
            </DialogTitle>
            <DialogDescription id="pending-description">
              {copy.description}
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
                  <span>载入云端主页</span>
                  <span className="text-[10px] font-normal opacity-75">
                    版本 v{pending.remote.meta.version}，更新于{' '}
                    {new Date(pending.remote.meta.updatedAt).toLocaleString('zh-CN')}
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
                  <span>从默认主页开始</span>
                  <span className="text-[10px] font-normal opacity-75">
                    使用内置搜索引擎与示例网址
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
                <span>使用本机数据</span>
                <span className="text-[10px] font-normal text-fg-subtle">
                  {pending?.remote ? '用当前浏览器数据覆盖云端' : '把当前设置与网址同步到云端'}
                </span>
              </span>
            </Button>
          </div>

          <p className="mt-3 text-center text-[10px] leading-relaxed text-fg-subtle">
            选择后可在「账户与云端」中随时重新同步或导出备份。
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
