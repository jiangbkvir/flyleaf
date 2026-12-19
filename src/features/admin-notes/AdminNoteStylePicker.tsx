import { Dices } from 'lucide-react'
import { useId } from 'react'
import { useI18n } from '@/lib/i18n'
import {
  NOTE_COLORS,
  NOTE_FONT_SIZE_MAX,
  NOTE_FONT_SIZE_MIN,
  randomNoteColor,
} from './model/note-board'

interface AdminNoteStylePickerProps {
  color: string
  fontSize: number
  disabled: boolean
  onColorChange: (color: string) => void
  onFontSizeChange: (fontSize: number) => void
}

export function AdminNoteStylePicker({
  color,
  fontSize,
  disabled,
  onColorChange,
  onFontSizeChange,
}: AdminNoteStylePickerProps) {
  const { t } = useI18n()
  const sizeId = useId()

  return (
    <>
      <div>
        <span className="mb-1.5 block text-xs font-bold tracking-wide text-[#5b5443]">
          {t('adminNotes.style.color')}
        </span>
        <div
          role="group"
          aria-label={t('adminNotes.style.color')}
          className="flex flex-wrap items-center gap-2"
        >
          {NOTE_COLORS.map((noteColor) => {
            const active = noteColor === color
            return (
              <button
                key={noteColor}
                type="button"
                aria-label={t('adminNotes.style.colorOption', {
                  color: noteColor,
                })}
                aria-pressed={active}
                title={t('adminNotes.style.colorOption', {
                  color: noteColor,
                })}
                className={`size-8 rounded-[8px] border-2 border-black/[0.06] shadow-[0_2px_4px_rgba(0,0,0,0.08)] transition hover:-translate-y-0.5 hover:shadow-[0_3px_8px_rgba(0,0,0,0.16)] ${
                  active
                    ? 'ring-2 ring-[#4a3a1f] ring-offset-2 ring-offset-[#fffaf0]'
                    : ''
                }`}
                style={{ backgroundColor: noteColor }}
                onClick={() => onColorChange(noteColor)}
              />
            )
          })}
          <button
            type="button"
            aria-label={t('adminNotes.style.random')}
            title={t('adminNotes.style.randomHint')}
            disabled={disabled}
            className="flex size-8 items-center justify-center rounded-[8px] border-2 border-[#b8a87c] bg-[#fffdf6] text-[#6b5a3a] shadow-[0_2px_4px_rgba(0,0,0,0.08)] transition hover:-translate-y-0.5 hover:bg-[#f0e6cd] hover:shadow-[0_3px_8px_rgba(0,0,0,0.16)] disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => onColorChange(randomNoteColor())}
          >
            <Dices className="size-4" aria-hidden="true" />
          </button>
          <label
            title={t('adminNotes.style.custom')}
            className="relative size-8 cursor-pointer overflow-hidden rounded-[8px] border-2 border-[#b8a87c] bg-[conic-gradient(#ff8a8a,#ffe98a,#9ee7c8,#9ad0ff,#c8b6ff,#f7a3d6,#ff8a8a)] shadow-[0_2px_4px_rgba(0,0,0,0.08)]"
          >
            <span className="sr-only">{t('adminNotes.style.custom')}</span>
            <input
              type="color"
              aria-label={t('adminNotes.style.custom')}
              value={color}
              className="size-full cursor-pointer opacity-0"
              onChange={(event) =>
                onColorChange(event.target.value.toLowerCase())
              }
            />
          </label>
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs font-bold tracking-wide text-[#5b5443]">
          <label htmlFor={sizeId}>{t('adminNotes.style.fontSize')}</label>
          <output
            htmlFor={sizeId}
            className="min-w-11 rounded-[6px] bg-[#f3ead2] px-1.5 py-0.5 text-center text-[11px] font-extrabold tabular-nums text-[#4a4234]"
          >
            {fontSize}px
          </output>
        </div>
        <input
          id={sizeId}
          type="range"
          min={NOTE_FONT_SIZE_MIN}
          max={NOTE_FONT_SIZE_MAX}
          step={1}
          value={fontSize}
          disabled={disabled}
          aria-label={t('adminNotes.style.fontSize')}
          className="h-2 w-full cursor-pointer accent-[#6b5a3a] disabled:cursor-not-allowed"
          onChange={(event) =>
            onFontSizeChange(Number.parseInt(event.target.value, 10))
          }
        />
      </div>
    </>
  )
}
