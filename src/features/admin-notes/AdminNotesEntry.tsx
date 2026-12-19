import { useState } from 'react'
import { m, useReducedMotion } from 'motion/react'
import { ChevronRight, Megaphone, StickyNote } from 'lucide-react'
import { Dialog, DialogTrigger } from '@/components/ui/dialog'
import { STATIC_MODE } from '@/lib/platform/runtime'
import { useAccount } from '@/store/account-store'
import { AdminNotesDialog } from './AdminNotesDialog'

export function AdminNotesEntry() {
  const { user } = useAccount()
  const reducedMotion = useReducedMotion()
  const [open, setOpen] = useState(false)
  if (STATIC_MODE) return null

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="group relative block min-h-14 w-full overflow-hidden rounded-[22px] p-px text-left shadow-[0_18px_34px_-24px_color-mix(in_srgb,var(--accent)_65%,transparent)] transition-transform duration-300 active:scale-[0.995] motion-reduce:transform-none"
          aria-label="打开管理员留言板"
          aria-haspopup="dialog"
          aria-expanded={open}
        >
          <m.span
            aria-hidden="true"
            className="absolute inset-0 rounded-[22px] bg-[linear-gradient(110deg,#5db31f,#43b9c3,#7768e8,#efb64d,#5db31f)] bg-[length:300%_100%]"
            animate={
              reducedMotion
                ? undefined
                : { backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }
            }
            transition={
              reducedMotion
                ? undefined
                : { duration: 9, repeat: Infinity, ease: 'linear' }
            }
          />
          <span className="relative m-[1.5px] flex min-h-14 items-center gap-3 overflow-hidden rounded-[20.5px] bg-[color-mix(in_srgb,var(--panel-strong)_92%,transparent)] px-4 py-2.5 sm:px-5">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -left-5 -top-10 size-24 rounded-full bg-accent/20 blur-2xl"
            />
            <span className="relative flex size-10 shrink-0 items-center justify-center">
              <span className="absolute size-9 rotate-[-7deg] rounded-[9px] bg-[#f6e7a8] shadow-[0_8px_18px_-10px_rgba(56,39,15,0.7)]">
                <span className="absolute -top-1 left-1/2 h-2.5 w-6 -translate-x-1/2 rotate-[3deg] rounded-[1px] bg-white/55" />
                <StickyNote className="absolute bottom-1.5 right-1.5 size-3 text-[#6d5a2d]" />
              </span>
              <span className="relative flex size-7 translate-x-1.5 translate-y-1.5 items-center justify-center rounded-full bg-accent text-accent-fg shadow-md">
                <Megaphone className="size-3.5" />
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold leading-5 text-fg">
                管理员留言板
              </span>
              <span className="block truncate text-[11px] leading-5 text-fg-subtle">
                公告与留言 · 所有人可见
              </span>
            </span>
            <ChevronRight
              className="size-4 shrink-0 text-fg-subtle transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-accent motion-reduce:transform-none"
              aria-hidden="true"
            />
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 skew-x-[-18deg] bg-gradient-to-r from-transparent via-white/35 to-transparent ${
                reducedMotion
                  ? 'hidden'
                  : 'opacity-0 transition-[transform,opacity] duration-700 group-hover:translate-x-[460%] group-hover:opacity-100'
              }`}
            />
          </span>
        </button>
      </DialogTrigger>
      <AdminNotesDialog
        open={open}
        accountKey={user?.id ?? 'anon'}
        isAdmin={user?.isAdmin === true}
      />
    </Dialog>
  )
}
