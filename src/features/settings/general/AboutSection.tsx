import { Puzzle, RotateCcw } from 'lucide-react'
import {
  SettingsActionRow,
  SettingsCard,
  SettingsNotice,
  SettingsRowList,
  SettingsSection,
} from '@/components/settings/SettingsSection'
import { SITE } from '@/config/site'
import { STATIC_MODE } from '@/lib/platform/runtime'

function GitHubIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 .7a11.3 11.3 0 0 0-3.57 22.03c.56.1.77-.24.77-.54v-2.1c-3.13.68-3.79-1.32-3.79-1.32-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.68.08-.68 1.13.08 1.72 1.16 1.72 1.16 1 1.72 2.63 1.22 3.27.93.1-.73.39-1.22.71-1.5-2.5-.29-5.13-1.25-5.13-5.56 0-1.23.44-2.23 1.16-3.02-.12-.29-.5-1.43.11-2.98 0 0 .94-.3 3.09 1.15a10.7 10.7 0 0 1 5.63 0c2.15-1.45 3.09-1.15 3.09-1.15.61 1.55.23 2.69.11 2.98.72.79 1.16 1.79 1.16 3.02 0 4.32-2.63 5.27-5.14 5.55.4.35.76 1.04.76 2.1v3.12c0 .3.2.65.78.54A11.3 11.3 0 0 0 12 .7Z" />
    </svg>
  )
}

export function AboutSection({
  onReset,
  resetDisabled = false,
}: {
  onReset: () => void
  resetDisabled?: boolean
}) {
  return (
    <SettingsSection title="关于" description="版本信息、开源项目与浏览器扩展入口。">
      <SettingsCard padded className="relative">
        <span className="pointer-events-none absolute -right-10 -top-14 size-36 rounded-full bg-[color-mix(in_srgb,var(--accent)_18%,transparent)] blur-3xl" />
        <span className="pointer-events-none absolute -bottom-16 -left-10 size-32 rounded-full bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] blur-3xl" />

        <div className="relative flex items-start gap-3">
          <img
            src={`${import.meta.env.BASE_URL}favicon.svg`}
            alt=""
            className="size-12 shrink-0 rounded-[16px] border border-white/20 shadow-[0_12px_28px_-14px_color-mix(in_srgb,var(--accent)_72%,transparent)]"
          />
          <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[15px] font-semibold leading-tight text-fg">
                {SITE.name} <span className="font-medium text-fg-muted">{SITE.latin}</span>
              </p>
              <p className="mt-1 text-[11px] text-fg-muted">{SITE.slogan}</p>
            </div>
            <span
              className="accent-soft shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold tabular-nums"
              aria-label={`当前版本 v${SITE.version}`}
            >
              v{SITE.version}
            </span>
          </div>
        </div>

        <p className="relative mt-3 text-[11px] leading-relaxed text-fg-muted">
          {SITE.description}
        </p>

        <div className="relative mt-3 flex flex-wrap gap-1.5 text-[10px] text-fg-subtle">
          <span className="rounded-full bg-tile px-2 py-1">本地优先</span>
          <span className="rounded-full bg-tile px-2 py-1">打开即用</span>
          <span className="rounded-full bg-tile px-2 py-1">
            {STATIC_MODE ? '静态部署' : '可选云同步'}
          </span>
        </div>

        <SettingsNotice className="relative mt-3">
          {STATIC_MODE
            ? '当前为静态版本，设置与数据只保存在本机浏览器，不会上传到服务器。'
            : '未登录时数据只保存在本机；登录后才会同步到你的 Cloudflare 账户。'}
        </SettingsNotice>
      </SettingsCard>

      <div className="space-y-2">
        <p className="px-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-fg-subtle">
          项目入口
        </p>
        <SettingsCard>
          <SettingsRowList>
            <SettingsActionRow
              icon={<GitHubIcon />}
              label="GitHub 开源仓库"
              description="查看源码、更新日志与问题反馈"
              href={SITE.links.github}
              external
            />
            <SettingsActionRow
              icon={<Puzzle className="size-4" />}
              label="Chrome 应用商店"
              description="安装扉页新标签页扩展"
              href={SITE.links.chromeWebStore}
              external
            />
          </SettingsRowList>
        </SettingsCard>
      </div>

      <SettingsCard>
        <SettingsActionRow
          icon={<RotateCcw />}
          label="恢复默认设置与数据"
          description="清除本机配置，操作无法撤销"
          tone="danger"
          aria-label="恢复"
          disabled={resetDisabled}
          onClick={onReset}
        />
      </SettingsCard>
    </SettingsSection>
  )
}
