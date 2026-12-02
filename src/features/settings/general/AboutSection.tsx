import { Info, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { SITE } from '@/config/site'
import { STATIC_MODE } from '@/lib/platform/runtime'

export function AboutSection({ onReset }: { onReset: () => void }) {
  return (
    <SettingsSection title="关于">
      <div className="space-y-2 rounded-xl border border-[var(--line)] px-3 py-3 text-[11px] leading-relaxed text-fg-muted">
        <p className="flex items-center gap-1.5 text-[12px] font-medium text-fg">
          <Info className="size-3.5" />
          {SITE.name} {SITE.latin} · v{SITE.version}
        </p>
        <p>{SITE.description}</p>
        <p className="text-fg-subtle">
          {STATIC_MODE
            ? '当前为静态版本，数据只保存在本机浏览器，不会上传到任何服务器。'
            : '本地优先。未登录时数据不会上传；登录后才会同步到你的 Cloudflare 账户。'}
        </p>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="w-full text-red-500 hover:text-red-500"
        onClick={onReset}
      >
        <RotateCcw className="size-3.5" />
        恢复默认设置与数据
      </Button>
    </SettingsSection>
  )
}
