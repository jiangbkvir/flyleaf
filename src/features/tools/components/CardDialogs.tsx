import type { ToolLayoutItem, ToolsData } from '@/types'
import { getWidget } from '@/widgets/registry'
import { WidgetCardProvider } from '@/widgets/kit/card-context'
import { cardTypeOf } from '@/lib/model/tools/layout'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

interface CardDialogsProps {
  store: ToolsData
  groupDialog: ToolLayoutItem | null
  groupValue: string
  onGroupOpenChange: (open: boolean) => void
  onGroupValueChange: (value: string) => void
  cardDialog: string | null
  cardValue: string
  onCardOpenChange: (open: boolean) => void
  onCardValueChange: (value: string) => void
  widgetSettingsId: string | null
  onWidgetSettingsOpenChange: (open: boolean) => void
  onRenameCard: (instanceId: string, name: string) => void
}

export function CardDialogs({
  store,
  groupDialog,
  groupValue,
  onGroupOpenChange,
  onGroupValueChange,
  cardDialog,
  cardValue,
  onCardOpenChange,
  onCardValueChange,
  widgetSettingsId,
  onWidgetSettingsOpenChange,
  onRenameCard,
}: CardDialogsProps) {
  return (
    <>
      <Dialog
        open={groupDialog !== null}
        onOpenChange={(open) => {
          if (!open) onGroupOpenChange(false)
        }}
      >
        <DialogContent className="max-w-sm p-5">
          <DialogHeader>
            <DialogTitle>重命名合并组</DialogTitle>
            <DialogDescription>留空则标题栏显示当前激活卡片的名称。</DialogDescription>
          </DialogHeader>
          <Input
            autoFocus
            value={groupValue}
            maxLength={24}
            placeholder="组合卡片"
            onChange={(event) => onGroupValueChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && groupDialog) {
                event.preventDefault()
                onRenameCard(groupDialog.i, groupValue)
                onGroupOpenChange(false)
              }
            }}
          />
          <DialogFooter className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => onGroupOpenChange(false)}>
              取消
            </Button>
            <Button
              onClick={() => {
                if (groupDialog) onRenameCard(groupDialog.i, groupValue)
                onGroupOpenChange(false)
              }}
            >
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={cardDialog !== null}
        onOpenChange={(open) => {
          if (!open) onCardOpenChange(false)
        }}
      >
        <DialogContent className="max-w-sm p-5">
          <DialogHeader>
            <DialogTitle>重命名卡片</DialogTitle>
            <DialogDescription>留空则恢复为该卡片的默认名称。</DialogDescription>
          </DialogHeader>
          <Input
            autoFocus
            value={cardValue}
            maxLength={24}
            placeholder={cardDialog ? getWidget(cardTypeOf(cardDialog))?.title : '卡片名称'}
            onChange={(event) => onCardValueChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && cardDialog) {
                event.preventDefault()
                onRenameCard(cardDialog, cardValue)
                onCardOpenChange(false)
              }
            }}
          />
          <DialogFooter className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => onCardOpenChange(false)}>
              取消
            </Button>
            <Button
              onClick={() => {
                if (cardDialog) onRenameCard(cardDialog, cardValue)
                onCardOpenChange(false)
              }}
            >
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {(() => {
        const typeId = widgetSettingsId ? cardTypeOf(widgetSettingsId) : null
        const config = widgetSettingsId ? store.cards[widgetSettingsId] : undefined
        const definition = typeId ? getWidget(typeId) : undefined
        const WidgetSettings = definition?.Settings
        if (!widgetSettingsId || !typeId || !definition || !WidgetSettings) return null
        return (
          <WidgetCardProvider
            instanceId={widgetSettingsId}
            type={config?.type ?? typeId}
          >
            <Dialog open onOpenChange={onWidgetSettingsOpenChange}>
              <DialogContent className="max-w-md p-5">
                <DialogHeader>
                  <DialogTitle>{definition.title}设置</DialogTitle>
                  <DialogDescription>设置会即时保存到当前卡片。</DialogDescription>
                </DialogHeader>
                <div className="mt-3">
                  <WidgetSettings />
                </div>
              </DialogContent>
            </Dialog>
          </WidgetCardProvider>
        )
      })()}
    </>
  )
}
