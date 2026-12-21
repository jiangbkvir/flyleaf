import {
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { Eraser, Pin, StickyNote } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { CreateAdminNoteInput } from '@/lib/api/admin-notes'
import { useI18n } from '@/lib/i18n'
import { AdminNoteStylePicker } from './AdminNoteStylePicker'
import {
  NOTE_COLOR_DEFAULT,
  NOTE_FONT_SIZE_DEFAULT,
  deriveNoteTitle,
  randomNotePlacement,
} from './model/note-board'

interface AdminNoteComposerProps {
  canManage: boolean
  pending: boolean
  offline: boolean
  error: string | null
  onCreate: (input: CreateAdminNoteInput) => Promise<boolean>
}

export function AdminNoteComposer({
  canManage,
  pending,
  offline,
  error,
  onCreate,
}: AdminNoteComposerProps) {
  const { t } = useI18n()
  const [text, setText] = useState('')
  const [color, setColor] = useState<string>(NOTE_COLOR_DEFAULT)
  const [fontSize, setFontSize] = useState(NOTE_FONT_SIZE_DEFAULT)
  const [validation, setValidation] = useState<string | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const contentId = useId()

  if (!canManage) return null

  const validationMessage = validation ?? error

  async function submit() {
    if (pending || offline) return
    const content = text.trim()
    if (!content) {
      setValidation(t('adminNotes.composer.empty'))
      textareaRef.current?.focus()
      return
    }
    setValidation(null)
    const placement = randomNotePlacement()
    const created = await onCreate({
      title: deriveNoteTitle(content, t('adminNotes.defaultTitle')),
      body: content,
      style: {
        color,
        fontSize,
        x: placement.x,
        y: placement.y,
        rotation: placement.rotation,
      },
    })
    if (created) {
      setText('')
      textareaRef.current?.focus()
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void submit()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      void submit()
    }
  }

  function clear() {
    setText('')
    setValidation(null)
    textareaRef.current?.focus()
  }

  return (
    <aside
      aria-label={t('adminNotes.composer.label')}
      className="rounded-[16px] border border-[#e3d9c0] bg-[#fffaf0] p-4 text-[#4a4234] shadow-[0_4px_14px_rgba(0,0,0,0.08)]"
    >
      <div className="mb-3 flex items-center gap-2.5">
        <span className="flex size-9 items-center justify-center rounded-[11px] bg-[#f0e6cd] text-[#6b5a3a]">
          <StickyNote className="size-4.5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-extrabold tracking-wide">
            {t('adminNotes.composer.title')}
          </h2>
          <p className="mt-0.5 text-[11px] leading-4 text-[#7a6f5a]">
            {t('adminNotes.composer.description')}
          </p>
        </div>
      </div>

      <form className="space-y-3.5" onSubmit={handleSubmit}>
        <AdminNoteStylePicker
          color={color}
          fontSize={fontSize}
          disabled={pending || offline}
          onColorChange={setColor}
          onFontSizeChange={setFontSize}
        />

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor={contentId}
              className="text-xs font-bold tracking-wide text-[#5b5443]"
            >
              {t('adminNotes.composer.content')}
            </label>
            <span className="text-[10px] tabular-nums text-[#8a7d65]">
              {text.length}/4000
            </span>
          </div>
          <textarea
            ref={textareaRef}
            id={contentId}
            rows={5}
            maxLength={4000}
            value={text}
            disabled={pending || offline}
            placeholder={t('adminNotes.composer.placeholder')}
            className="admin-note-handwriting min-h-[112px] w-full resize-y rounded-[10px] border-2 border-[#d8caa8] bg-[#fffdf6] px-3 py-2.5 text-sm leading-6 text-[#2d2a26] outline-none transition placeholder:text-[#a49880] focus:border-[#a88b48] focus:ring-[3px] focus:ring-[#a88b48]/20 disabled:cursor-not-allowed disabled:opacity-60"
            onChange={(event) => {
              setText(event.target.value)
              if (validation) setValidation(null)
            }}
            onKeyDown={handleKeyDown}
          />
        </div>

        {validationMessage ? (
          <p
            role="alert"
            className="rounded-[10px] border border-[#c56b45]/25 bg-[#b6432e]/10 px-3 py-2 text-xs leading-5 text-[#8f3424]"
          >
            {validationMessage}
          </p>
        ) : null}
        {offline ? (
          <p
            role="status"
            className="rounded-[10px] border border-[#c59a45]/25 bg-[#f3dca7]/50 px-3 py-2 text-xs leading-5 text-[#6b4f1e]"
          >
            {t('adminNotes.composer.offline')}
          </p>
        ) : null}

        <div className="flex gap-2 pt-0.5">
          <Button
            type="submit"
            disabled={pending || offline}
            className="h-11 flex-1 rounded-[10px] bg-[linear-gradient(180deg,#6b5a3a_0%,#4d3f24_100%)] px-4 text-sm font-extrabold tracking-wide text-[#fdf6e1] shadow-[0_3px_10px_rgba(77,63,36,0.3)] hover:brightness-105"
          >
            <Pin aria-hidden="true" />
            {pending
              ? t('adminNotes.composer.submitting')
              : t('adminNotes.composer.submit')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            className="h-11 rounded-[10px] bg-[#f0e6cd] px-4 text-sm font-extrabold text-[#4a4234] hover:bg-[#e6d8b0]"
            onClick={clear}
          >
            <Eraser aria-hidden="true" />
            {t('adminNotes.composer.clear')}
          </Button>
        </div>
      </form>

      <p className="mt-3 text-[11px] leading-5 text-[#7a6f5a]">
        <kbd className="rounded-[4px] border border-[#c8b78b] bg-white px-1.5 py-px font-sans text-[10px] text-[#5b5443]">
          Ctrl
        </kbd>{' '}
        /{' '}
        <kbd className="rounded-[4px] border border-[#c8b78b] bg-white px-1.5 py-px font-sans text-[10px] text-[#5b5443]">
          ⌘
        </kbd>{' '}
        +{' '}
        <kbd className="rounded-[4px] border border-[#c8b78b] bg-white px-1.5 py-px font-sans text-[10px] text-[#5b5443]">
          Enter
        </kbd>{' '}
        {t('adminNotes.composer.hint')}
      </p>
    </aside>
  )
}
