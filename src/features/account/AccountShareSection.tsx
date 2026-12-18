import { useEffect, useState } from 'react'
import { Cloud, CloudOff, Copy, ExternalLink, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { isValidSlug } from '@/lib/model/share/share'
import { useAccount } from '@/store/account-store'

export function AccountShareSection() {
  const { meta, saveShare } = useAccount()
  const [slug, setSlug] = useState(meta?.slug ?? '')
  const [isPublic, setIsPublic] = useState(meta?.isPublic ?? false)
  const [shareBusy, setShareBusy] = useState(false)

  useEffect(() => {
    if (meta) {
      setSlug(meta.slug)
      setIsPublic(meta.isPublic)
    }
  }, [meta])

  const publicUrl = `${window.location.origin}/u/${slug}`

  async function onSaveShare() {
    if (isPublic && !isValidSlug(slug)) {
      toast.error('分享地址需为 3–24 位小写字母、数字或连字符')
      return
    }
    setShareBusy(true)
    try {
      await saveShare({ isPublic, slug })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '保存失败')
    } finally {
      setShareBusy(false)
    }
  }

  return (
    <section className="space-y-3 rounded-2xl border border-[var(--line)] p-4">
      <div className="flex items-center gap-2">
        {meta?.isPublic ? (
          <Cloud className="size-4 text-accent" />
        ) : (
          <CloudOff className="size-4 text-fg-subtle" />
        )}
        <h3 className="text-sm font-semibold text-fg">公开主页</h3>
        <span className="ml-auto text-[10px] text-fg-subtle">
          版本 v{meta?.version ?? 0}
        </span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[12px] text-fg">开启分享</p>
          <p className="text-[10px] leading-relaxed text-fg-subtle">
            访问者看到的是实时最新数据；隐藏的网址、收藏夹与邮箱不会公开。
          </p>
        </div>
        <Switch checked={isPublic} onCheckedChange={setIsPublic} aria-label="开启公开主页" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="share-slug">分享地址</Label>
        <div className="flex items-center gap-2">
          <span className="shrink-0 text-[11px] text-fg-subtle">/u/</span>
          <Input
            id="share-slug"
            value={slug}
            onChange={(event) => setSlug(event.target.value.toLowerCase())}
            placeholder="your-name"
            maxLength={24}
          />
        </div>
      </div>
      {isPublic && isValidSlug(slug) ? (
        <div className="flex items-center gap-1.5 rounded-xl bg-tile px-3 py-2">
          <a
            href={publicUrl}
            target="_blank"
            rel="noreferrer"
            className="min-w-0 flex-1 truncate text-[11px] text-fg-muted hover:text-fg"
          >
            {publicUrl}
          </a>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText(publicUrl)
              toast.success('分享链接已复制')
            }}
            className="flex size-7 items-center justify-center rounded-full text-fg-subtle hover:bg-tile-hover hover:text-fg"
            aria-label="复制分享链接"
          >
            <Copy className="size-3.5" />
          </button>
          <a
            href={publicUrl}
            target="_blank"
            rel="noreferrer"
            className="flex size-7 items-center justify-center rounded-full text-fg-subtle hover:bg-tile-hover hover:text-fg"
            aria-label="打开公开主页"
          >
            <ExternalLink className="size-3.5" />
          </a>
        </div>
      ) : null}
      <Button size="sm" className="w-full" onClick={onSaveShare} disabled={shareBusy}>
        {shareBusy ? <Loader2 className="size-3.5 animate-spin" /> : null}
        保存分享设置
      </Button>
    </section>
  )
}
