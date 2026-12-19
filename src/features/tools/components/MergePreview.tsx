import { createPortal } from 'react-dom'
import { Layers2 } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import type { MergeCandidate } from '../hooks/use-tool-drag-merge'

export function MergePreview({ candidate }: { candidate: MergeCandidate | null }) {
  const { t } = useI18n()
  if (!candidate || typeof document === 'undefined') return null
  return createPortal(
    <div
      aria-hidden
      className="animate-fade-in pointer-events-none fixed z-[65] rounded-[20px] border-2 border-accent/70 bg-accent/10 shadow-xl shadow-accent/20"
      style={{
        left: candidate.screenRect.left,
        top: candidate.screenRect.top,
        width: candidate.screenRect.width,
        height: candidate.screenRect.height,
      }}
    >
      <span className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-accent px-3 py-1.5 text-xs font-medium text-accent-fg shadow-lg">
        <Layers2 className="size-3.5" />
        {t('tools.dropToMerge')}
      </span>
    </div>,
    document.body,
  )
}
