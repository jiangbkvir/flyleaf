import { useState } from 'react'
import { m, useReducedMotion } from 'motion/react'
import { Dialog, DialogTrigger } from '@/components/ui/dialog'
import { useI18n } from '@/lib/i18n'
import { STATIC_MODE } from '@/lib/platform/runtime'
import { useAccount } from '@/store/account-store'
import { AdminNotesDialog } from './AdminNotesDialog'

export function AdminNotesEntry() {
  const { t } = useI18n()
  const { user } = useAccount()
  const reducedMotion = useReducedMotion()
  const [open, setOpen] = useState(false)
  if (STATIC_MODE) return null

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="group relative block min-h-14 w-full overflow-hidden rounded-[22px] p-px text-center shadow-[0_18px_34px_-24px_color-mix(in_srgb,var(--accent)_65%,transparent)] transition-transform duration-300 active:scale-[0.995] motion-reduce:transform-none"
          aria-label={t('adminNotes.entry.open')}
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
          <m.span
            className="relative m-[1.5px] flex min-h-14 items-center justify-center overflow-hidden rounded-[20.5px] bg-[linear-gradient(120deg,color-mix(in_srgb,var(--panel-strong)_96%,transparent),color-mix(in_srgb,var(--panel-strong)_82%,#43b9c3),color-mix(in_srgb,var(--panel-strong)_90%,#7768e8),color-mix(in_srgb,var(--panel-strong)_82%,#efb64d),color-mix(in_srgb,var(--panel-strong)_96%,transparent))] bg-[length:280%_280%] px-4 py-2.5 text-center sm:px-5"
            animate={
              reducedMotion
                ? undefined
                : { backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }
            }
            transition={
              reducedMotion
                ? undefined
                : { duration: 12, repeat: Infinity, ease: 'linear' }
            }
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -left-5 -top-10 size-24 rounded-full bg-accent/20 blur-2xl"
            />
            <span className="relative flex w-full flex-col items-center justify-center">
              <span className="block text-[16px] font-semibold leading-5 text-fg">
                {t('adminNotes.entry.title')}
              </span>
            </span>
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 skew-x-[-18deg] bg-gradient-to-r from-transparent via-white/35 to-transparent ${
                reducedMotion
                  ? 'hidden'
                  : 'opacity-0 transition-[transform,opacity] duration-700 group-hover:translate-x-[460%] group-hover:opacity-100'
              }`}
            />
          </m.span>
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
