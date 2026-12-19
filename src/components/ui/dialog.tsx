import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ComponentProps } from 'react'
import { MotionIconButton } from '@/components/motion/MotionIconControl'
import { useI18n } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger
export const DialogClose = DialogPrimitive.Close

export function DialogContent({
  className,
  children,
  showClose = true,
  layer = 50,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & { showClose?: boolean; layer?: number }) {
  const { t } = useI18n()

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[6px] data-[state=open]:animate-fade-in data-[state=closed]:animate-overlay-out"
        style={{ zIndex: layer }}
      />
      <DialogPrimitive.Content
        className={cn(
          'glass-panel fixed left-1/2 top-1/2 z-50 max-h-[88svh] w-[calc(100vw-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[28px] p-0 data-[state=open]:animate-dialog-in data-[state=closed]:animate-dialog-out',
          className,
        )}
        style={{ zIndex: layer + 1 }}
        {...props}
      >
        {children}
        {showClose ? (
          <DialogPrimitive.Close asChild>
            <MotionIconButton
              effect="spin"
              interaction="pop"
              className="absolute right-4 top-4 z-10 flex size-9 items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-tile hover:text-fg"
              icon={<X className="size-4" />}
            >
              <span className="sr-only">{t('common.close')}</span>
            </MotionIconButton>
          </DialogPrimitive.Close>
        ) : null}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

export function DialogHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex flex-col gap-1.5', className)} {...props} />
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn('text-lg font-semibold tracking-tight text-fg', className)}
      {...props}
    />
  )
}

export function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn('text-sm leading-relaxed text-fg-muted', className)}
      {...props}
    />
  )
}

export function DialogFooter({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex items-center justify-end gap-2', className)} {...props} />
}
