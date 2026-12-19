import { useEffect, useState } from 'react'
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
import { Textarea } from '@/components/ui/textarea'
import type { LinkItem } from '@/types'
import { normalizeUrl } from '@/lib/utils'
import { useI18n } from '@/lib/i18n'
import { toast } from 'sonner'

export function LinkFormDialog({
  open,
  onOpenChange,
  initial,
  defaultGroupId,
  onSubmit,
  mode = 'edit',
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial?: LinkItem
  defaultGroupId?: string
  onSubmit: (data: { title: string; url: string; icon?: string; description?: string }, groupId: string) => void
  mode?: 'add' | 'edit'
}) {
  const { t } = useI18n()
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [icon, setIcon] = useState('')
  const [description, setDescription] = useState('')
  const [groupId, setGroupId] = useState('')

  useEffect(() => {
    if (!open) return
    setTitle(initial?.title ?? '')
    setUrl(initial?.url ?? '')
    setIcon(initial?.icon ?? '')
    setDescription(initial?.description ?? '')
    setGroupId(defaultGroupId ?? '')
  }, [open, initial, defaultGroupId])

  function submit() {
    if (!title.trim()) {
      toast.error(t('components.linkForm.nameRequired'))
      return
    }
    const normalized = normalizeUrl(url)
    if (!normalized) {
      toast.error(t('components.linkForm.urlRequired'))
      return
    }
    try {
      new URL(normalized)
    } catch {
      toast.error(t('components.linkForm.urlInvalid'))
      return
    }
    if (!groupId) {
      toast.error(t('components.linkForm.groupMissing'))
      return
    }
    onSubmit(
      {
        title: title.trim(),
        url: normalized,
        icon: icon.trim(),
        description: description.trim(),
      },
      groupId,
    )
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-6" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>
            {mode === 'add'
              ? t('components.linkForm.addTitle')
              : t('components.linkForm.editTitle')}
          </DialogTitle>
          <DialogDescription>{t('components.linkForm.description')}</DialogDescription>
        </DialogHeader>

        <div className="mt-5 space-y-3.5">
          <div>
            <Label htmlFor="link-title">{t('components.linkForm.name')}</Label>
            <Input
              id="link-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t('components.linkForm.namePlaceholder')}
              autoFocus
            />
          </div>
          <div>
            <Label htmlFor="link-url">{t('components.linkForm.url')}</Label>
            <Input
              id="link-url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder={t('components.linkForm.urlPlaceholder')}
              spellCheck={false}
            />
          </div>
          <div>
            <Label htmlFor="link-icon">{t('components.linkForm.icon')}</Label>
            <Input
              id="link-icon"
              value={icon}
              onChange={(event) => setIcon(event.target.value)}
              placeholder="https://example.com/icon.png"
              spellCheck={false}
            />
          </div>
          <div>
            <Label htmlFor="link-desc">{t('components.linkForm.descriptionLabel')}</Label>
            <Textarea
              id="link-desc"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={t('components.linkForm.descriptionPlaceholder')}
              className="min-h-16"
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button size="sm" onClick={submit}>
            {mode === 'add' ? t('common.add') : t('common.save')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
