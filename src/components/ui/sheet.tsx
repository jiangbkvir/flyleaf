import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ComponentProps } from 'react'
import { MotionIconButton } from '@/components/motion/MotionIconControl'
import { useI18n } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export const Sheet = DialogPrimitive.Root
export const SheetTrigger = DialogPrimitive.Trigger
export const SheetClose = DialogPrimitive.Close

type SheetSide = 'right' | 'left' | 'bottom'

export function SheetContent({
  className,
  children,
  side = 'right',
  showClose = true,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & {
  side?: SheetSide
  showClose?: boolean
}) {
  const { t } = useI18n()

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[3px] data-[state=open]:animate-fade-in data-[state=closed]:animate-overlay-out" />
      <DialogPrimitive.Content
        className={cn(
          'glass-panel fixed z-50 flex flex-col overflow-hidden outline-none',
          side === 'right' &&
            'inset-y-3 right-3 w-[420px] max-w-[calc(100vw-1.5rem)] rounded-[28px] data-[state=open]:animate-sheet-right-in data-[state=closed]:animate-sheet-right-out',
          side === 'left' &&
            'inset-y-3 left-3 w-[420px] max-w-[calc(100vw-1.5rem)] rounded-[28px] data-[state=open]:animate-sheet-left-in data-[state=closed]:animate-sheet-left-out',
          side === 'bottom' &&
            'inset-x-0 bottom-0 max-h-[92svh] rounded-t-[28px] border-b-0 data-[state=open]:animate-sheet-bottom-in data-[state=closed]:animate-sheet-bottom-out',
          className,
        )}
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

export const SheetTitle = DialogPrimitive.Title
export const SheetDescription = DialogPrimitive.Description
