import { useEffect, useState, type FormEvent } from 'react'
import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  ExternalLink,
  KeyRound,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { toast } from 'sonner'
import { TurnstileField } from '@/components/TurnstileField'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { getMediaQuota } from '@/lib/api/cloud'
import { isValidSlug } from '@/lib/model/share/share'
import { formatFileSize } from '@/lib/utils'
import { authorizeExtension } from '@/lib/platform/extension'
import { IS_EXTENSION_BUILD } from '@/lib/platform/runtime'
import { useAccount } from '@/store/account-store'
import { cn } from '@/lib/utils'

function AuthForm() {
  const { login, register } = useAccount()
  const [tab, setTab] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [turnstileToken, setTurnstileToken] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    if (tab === 'register' && password !== confirmPassword) {
      toast.error('两次输入的密码不一致')
      return
    }
    setBusy(true)
    try {
      if (tab === 'login') {
        await login({ email, password, turnstileToken })
        toast.success('登录成功')
      } else {
        await register({ email, password, displayName, turnstileToken })
        toast.success('账户已创建')
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '操作失败，请稍后重试')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Tabs value={tab} onValueChange={(value) => setTab(value as 'login' | 'register')}>
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="login">登录</TabsTrigger>
        <TabsTrigger value="register">注册</TabsTrigger>
      </TabsList>

      <form onSubmit={submit} className="mt-5 space-y-4">
        <TabsContent value="register" className="mt-0 space-y-1.5">
          <Label htmlFor="account-name">昵称</Label>
          <Input
            id="account-name"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            placeholder="公开主页会显示这个名字"
            maxLength={32}
            autoComplete="nickname"
          />
        </TabsContent>

        <div className="space-y-1.5">
          <Label htmlFor="account-email">邮箱</Label>
          <Input
            id="account-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="account-password">密码</Label>
          <Input
            id="account-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={tab === 'register' ? '至少 8 个字符' : '请输入密码'}
            autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
            required
            minLength={tab === 'register' ? 8 : undefined}
          />
        </div>

        <TabsContent value="register" className="mt-0 space-y-1.5">
          <Label htmlFor="account-password-confirm">确认密码</Label>
          <Input
            id="account-password-confirm"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="再输入一次密码"
            autoComplete="new-password"
            required
          />
        </TabsContent>

        <TurnstileField onToken={setTurnstileToken} />

        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : null}
          {tab === 'login' ? '登录' : '创建账户'}
        </Button>

        <p className="text-center text-[10px] leading-relaxed text-fg-subtle">
          不登录也能完整使用本地功能。登录只用于多设备同步与公开分享：
          设置与网址同步到 Cloudflare D1，上传的图片与视频存入 R2。
        </p>
      </form>
    </Tabs>
  )
}

function ExtensionAuthForm() {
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

function SignedInPanel() {
  const {
    user,
    meta,
    syncState,
    syncError,
    saveShare,
    saveAccount,
    syncNow,
    logout,
    setAccountOpen,
  } = useAccount()
  const [slug, setSlug] = useState(meta?.slug ?? '')
  const [isPublic, setIsPublic] = useState(meta?.isPublic ?? false)
  const [shareBusy, setShareBusy] = useState(false)
  const [name, setName] = useState(user?.displayName ?? '')
  const [accountBusy, setAccountBusy] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [quota, setQuota] = useState<{ used: number; limit: number } | null>(null)

  useEffect(() => {
    if (meta) {
      setSlug(meta.slug)
      setIsPublic(meta.isPublic)
    }
  }, [meta])

  useEffect(() => {
    if (user) setName(user.displayName)
  }, [user])

  useEffect(() => {
    let cancelled = false
    getMediaQuota()
      .then((result) => {
        if (!cancelled) setQuota({ used: result.used, limit: result.limit })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [meta?.version])

  if (!user) return null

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

  async function onSaveAccount() {
    setAccountBusy(true)
    try {
      await saveAccount({
        displayName: name,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      })
      setCurrentPassword('')
      setNewPassword('')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '保存失败')
    } finally {
      setAccountBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 rounded-2xl bg-tile px-4 py-3">
        <span className="accent-solid flex size-11 shrink-0 items-center justify-center rounded-full text-base font-semibold text-[var(--accent-fg)]">
          {user.displayName.trim().slice(0, 1).toUpperCase() || <UserRound className="size-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-fg">{user.displayName}</p>
          <p className="truncate text-[11px] text-fg-subtle">{user.email}</p>
        </div>
        <span
          className={cn(
            'flex items-center gap-1 rounded-full px-2 py-1 text-[10px]',
            syncState === 'error'
              ? 'bg-red-500/10 text-red-500'
              : syncState === 'syncing'
                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
          )}
        >
          {syncState === 'syncing' ? (
            <Loader2 className="size-3 animate-spin" />
          ) : (
            <Check className="size-3" />
          )}
          {syncState === 'syncing'
            ? '同步中'
            : syncState === 'error'
              ? '同步失败'
              : '已同步'}
        </span>
      </div>

      {syncError ? (
        <p className="rounded-xl bg-red-500/10 px-3 py-2 text-[11px] text-red-500">
          {syncError}
        </p>
      ) : null}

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
          <Switch
            checked={isPublic}
            onCheckedChange={setIsPublic}
            aria-label="开启公开主页"
          />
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

      <section className="space-y-3 rounded-2xl border border-[var(--line)] p-4">
        <div className="flex items-center gap-2">
          <RefreshCw className="size-4 text-fg-muted" />
          <h3 className="text-sm font-semibold text-fg">同步与媒体</h3>
        </div>
        <div className="flex items-center justify-between text-[11px] text-fg-muted">
          <span>媒体空间</span>
          <span className="tabular">
            {quota ? `${formatFileSize(quota.used)} / ${formatFileSize(quota.limit)}` : '读取中…'}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-tile">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-500"
            style={{ width: quota ? `${Math.min(100, (quota.used / quota.limit) * 100)}%` : '0%' }}
          />
        </div>
        <Button
          size="sm"
          variant="secondary"
          className="w-full"
          onClick={() => void syncNow()}
          disabled={syncState === 'syncing'}
        >
          <RefreshCw className={cn('size-3.5', syncState === 'syncing' && 'animate-spin')} />
          立即同步
        </Button>
      </section>

      <details className="group rounded-2xl border border-[var(--line)] p-4">
        <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-fg">
          <ShieldCheck className="size-4 text-fg-muted" />
          账户信息
        </summary>
        <div className="mt-3 space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="account-display-name">昵称</Label>
            <Input
              id="account-display-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={32}
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="account-current-password">当前密码</Label>
              <Input
                id="account-current-password"
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                placeholder="仅修改密码时填写"
                autoComplete="current-password"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="account-new-password">新密码</Label>
              <Input
                id="account-new-password"
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="至少 8 个字符"
                autoComplete="new-password"
              />
            </div>
          </div>
          <Button size="sm" variant="secondary" className="w-full" onClick={onSaveAccount} disabled={accountBusy}>
            {accountBusy ? <Loader2 className="size-3.5 animate-spin" /> : <KeyRound className="size-3.5" />}
            保存账户信息
          </Button>
        </div>
      </details>

      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="ghost"
          className="flex-1 text-red-500 hover:text-red-500"
          onClick={() => {
            setAccountOpen(false)
            void logout()
          }}
        >
          <LogOut className="size-3.5" />
          退出登录
        </Button>
      </div>
    </div>
  )
}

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
              <SignedInPanel />
            ) : IS_EXTENSION_BUILD ? (
              <ExtensionAuthForm />
            ) : (
              <AuthForm />
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
