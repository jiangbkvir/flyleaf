import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { TurnstileField } from '@/components/TurnstileField'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAccount } from '@/store/account-store'

export function AccountAuthForm() {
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
