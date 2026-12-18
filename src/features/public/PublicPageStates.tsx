import { Home, Loader2 } from 'lucide-react'

export function PublicProfileLoading() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-3 bg-[#0b0d10] text-white/60">
      <Loader2 className="size-5 animate-spin" />
      <p className="text-[11px] uppercase tracking-[0.2em]">加载主页</p>
    </div>
  )
}

export function PublicProfileError({ error }: { error: string }) {
  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center bg-[#0b0d10] px-6 text-center text-white">
      <div className="glass-panel max-w-md rounded-3xl px-8 py-10">
        <p className="text-[11px] uppercase tracking-[0.24em] text-white/40">Flyleaf</p>
        <h1 className="mt-3 text-xl font-semibold">这个主页暂时无法访问</h1>
        <p className="mt-2 text-sm leading-relaxed text-white/60">{error}</p>
        <a
          href="/"
          className="accent-solid accent-glow mt-6 inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium text-[var(--accent-fg)]"
        >
          <Home className="size-4" />
          回到扉页
        </a>
      </div>
    </div>
  )
}
