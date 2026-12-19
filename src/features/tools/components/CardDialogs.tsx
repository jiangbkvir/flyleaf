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
import { useI18n } from '@/lib/i18n'
import { widgetTitle } from '@/widgets/i18n/meta'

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
  const { t, ...i18n } = useI18n()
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
            <DialogTitle>{t('tools.groupRenameTitle')}</DialogTitle>
            <DialogDescription>{t('tools.groupRenameDescription')}</DialogDescription>
          </DialogHeader>
          <Input
            autoFocus
            value={groupValue}
            maxLength={24}
            placeholder={t('tools.groupNamePlaceholder')}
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
              {t('common.cancel')}
            </Button>
            <Button
              onClick={() => {
                if (groupDialog) onRenameCard(groupDialog.i, groupValue)
                onGroupOpenChange(false)
              }}
            >
              {t('common.save')}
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
            <DialogTitle>{t('tools.cardRenameTitle')}</DialogTitle>
            <DialogDescription>{t('tools.cardRenameDescription')}</DialogDescription>
          </DialogHeader>
          <Input
            autoFocus
            value={cardValue}
            maxLength={24}
            placeholder={
              cardDialog
                ? (() => {
                    const definition = getWidget(cardTypeOf(cardDialog))
                    return definition ? widgetTitle(i18n, definition.id) : t('tools.cardName')
                  })()
                : t('tools.cardName')
            }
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
              {t('common.cancel')}
            </Button>
            <Button
              onClick={() => {
                if (cardDialog) onRenameCard(cardDialog, cardValue)
                onCardOpenChange(false)
              }}
            >
              {t('common.save')}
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
                  <DialogTitle>
                    {widgetTitle(i18n, definition.id)}{t('tools.settingsSuffix')}
                  </DialogTitle>
                  <DialogDescription>{t('tools.settingsDescription')}</DialogDescription>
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
