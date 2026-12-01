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
      toast.error('请填写网址名称')
      return
    }
    const normalized = normalizeUrl(url)
    if (!normalized) {
      toast.error('请填写网址')
      return
    }
    try {
      new URL(normalized)
    } catch {
      toast.error('网址格式不正确')
      return
    }
    if (!groupId) {
      toast.error('当前分类还没有可保存的分组')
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
          <DialogTitle>{mode === 'add' ? '添加网址' : '编辑网址'}</DialogTitle>
          <DialogDescription>
            图标留空时会自动尝试获取站点 favicon，失败后使用名称首字。
          </DialogDescription>
        </DialogHeader>

        <div className="mt-5 space-y-3.5">
          <div>
            <Label htmlFor="link-title">名称</Label>
            <Input
              id="link-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="例如：GitHub"
              autoFocus
            />
          </div>
          <div>
            <Label htmlFor="link-url">网址</Label>
            <Input
              id="link-url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="github.com"
              spellCheck={false}
            />
          </div>
          <div>
            <Label htmlFor="link-icon">图标 URL（可选）</Label>
            <Input
              id="link-icon"
              value={icon}
              onChange={(event) => setIcon(event.target.value)}
              placeholder="https://example.com/icon.png"
              spellCheck={false}
            />
          </div>
          <div>
            <Label htmlFor="link-desc">描述（可选）</Label>
            <Textarea
              id="link-desc"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="一句话说明这个站点"
              className="min-h-16"
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button size="sm" onClick={submit}>
            {mode === 'add' ? '添加' : '保存'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
