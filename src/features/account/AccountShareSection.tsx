import { useEffect, useState } from 'react'
import { Cloud, CloudOff, Copy, ExternalLink, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { SITE } from '@/config/site'
import { useI18n } from '@/lib/i18n'
import { isValidSlug, publicProfileUrl } from '@/lib/model/share/share'
import { IS_EXTENSION_BUILD } from '@/lib/platform/runtime'
import { useAccount } from '@/store/account-store'

export function AccountShareSection() {
  const { meta, saveShare } = useAccount()
  const { t } = useI18n()
  const [slug, setSlug] = useState(meta?.slug ?? '')
  const [isPublic, setIsPublic] = useState(meta?.isPublic ?? false)
  const [shareBusy, setShareBusy] = useState(false)

  useEffect(() => {
    if (meta) {
      setSlug(meta.slug)
      setIsPublic(meta.isPublic)
    }
  }, [meta])

  const publicOrigin = IS_EXTENSION_BUILD ? SITE.webUrl : window.location.origin
  const publicUrl = publicProfileUrl(publicOrigin, slug)

  async function onSaveShare() {
    if (isPublic && !isValidSlug(slug)) {
      toast.error(t('account.share.invalidSlug'))
      return
    }
    setShareBusy(true)
    try {
      await saveShare({ isPublic, slug })
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t('account.share.saveFailed'),
      )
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
        <h3 className="text-sm font-semibold text-fg">
          {t('account.share.title')}
        </h3>
        <span className="ml-auto text-[10px] text-fg-subtle">
          {t('account.share.version', { version: meta?.version ?? 0 })}
        </span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[12px] text-fg">{t('account.share.enable')}</p>
          <p className="text-[10px] leading-relaxed text-fg-subtle">
            {t('account.share.description')}
          </p>
        </div>
        <Switch
          checked={isPublic}
          onCheckedChange={setIsPublic}
          aria-label={t('account.share.enableLabel')}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="share-slug">{t('account.share.slug')}</Label>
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
              toast.success(t('account.share.copied'))
            }}
            className="flex size-7 items-center justify-center rounded-full text-fg-subtle hover:bg-tile-hover hover:text-fg"
            aria-label={t('account.share.copyLabel')}
          >
            <Copy className="size-3.5" />
          </button>
          <a
            href={publicUrl}
            target="_blank"
            rel="noreferrer"
            className="flex size-7 items-center justify-center rounded-full text-fg-subtle hover:bg-tile-hover hover:text-fg"
            aria-label={t('account.share.openLabel')}
          >
            <ExternalLink className="size-3.5" />
          </a>
        </div>
      ) : null}
      <Button size="sm" className="w-full" onClick={onSaveShare} disabled={shareBusy}>
        {shareBusy ? <Loader2 className="size-3.5 animate-spin" /> : null}
        {t('account.share.save')}
      </Button>
    </section>
  )
}
