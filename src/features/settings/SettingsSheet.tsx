import { Palette, Search, Settings2, Globe2, SlidersHorizontal } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useIsMobile } from '@/lib/ui/use-media-query'
import { SITE } from '@/config/site'
import { AppearanceSettings } from './AppearanceSettings'
import { GeneralSettings } from './GeneralSettings'
import { SearchEngineSettings } from './SearchEngineSettings'
import { SiteSettings } from './SiteSettings'
import { useI18n } from '@/lib/i18n'

export type SettingsTab = 'appearance' | 'search' | 'sites' | 'general'

export function SettingsSheet({
  open,
  onOpenChange,
  tab,
  onTabChange,
  onOpenWallpaper,
  onPrefetchWallpaper,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  tab: SettingsTab
  onTabChange: (tab: SettingsTab) => void
  onOpenWallpaper: () => void
  onPrefetchWallpaper?: () => void
}) {
  const isMobile = useIsMobile()
  const { t } = useI18n()

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isMobile ? 'bottom' : 'right'}
        className="z-[60]"
        aria-describedby="settings-description"
      >
        <SheetTitle className="sr-only">{t('settings.title')}</SheetTitle>
        <SheetDescription id="settings-description" className="sr-only">
          {t('settings.description')}
        </SheetDescription>

        {isMobile ? (
          <div className="flex justify-center pt-2.5">
            <span className="h-1 w-10 rounded-full bg-[color-mix(in_srgb,var(--fg)_18%,transparent)]" />
          </div>
        ) : null}

        <div className="px-5 pb-3 pt-5">
          <div className="flex items-center gap-2">
            <span className="accent-soft flex size-8 items-center justify-center rounded-[10px]">
              <Settings2 className="size-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold leading-tight text-fg">{t('settings.title')}</h2>
              <p className="text-[10px] uppercase tracking-[0.18em] text-fg-subtle">
                {t('common.brandLatin')} {t('settings.title')}
              </p>
            </div>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col px-4">
          <Tabs
            value={tab}
            onValueChange={(value) => onTabChange(value as SettingsTab)}
            className="flex min-h-0 flex-1 flex-col"
          >
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="appearance">
                <Palette className="size-3.5 transition-transform duration-300 ease-out group-hover:-rotate-6 group-hover:scale-110 group-data-[state=active]:rotate-6 group-data-[state=active]:scale-110" />
                {t('settings.appearance')}
              </TabsTrigger>
              <TabsTrigger value="search">
                <Search className="size-3.5 transition-transform duration-300 ease-out group-hover:scale-110 group-data-[state=active]:rotate-6 group-data-[state=active]:scale-110" />
                {t('settings.search')}
              </TabsTrigger>
              <TabsTrigger value="sites">
                <Globe2 className="size-3.5 transition-transform duration-300 ease-out group-hover:rotate-6 group-hover:scale-110 group-data-[state=active]:-rotate-6 group-data-[state=active]:scale-110" />
                {t('settings.sites')}
              </TabsTrigger>
              <TabsTrigger value="general">
                <SlidersHorizontal className="size-3.5 transition-transform duration-300 ease-out group-hover:-rotate-6 group-hover:scale-110 group-data-[state=active]:rotate-6 group-data-[state=active]:scale-110" />
                {t('settings.general')}
              </TabsTrigger>
            </TabsList>

            <div className="mt-4 min-h-0 flex-1 overflow-y-auto pb-6 pr-1">
              <TabsContent value="appearance">
                <AppearanceSettings
                  onOpenWallpaper={onOpenWallpaper}
                  onPrefetchWallpaper={onPrefetchWallpaper}
                />
              </TabsContent>
              <TabsContent value="search">
                <SearchEngineSettings />
              </TabsContent>
              <TabsContent value="sites">
                <SiteSettings />
              </TabsContent>
              <TabsContent value="general">
                <GeneralSettings />
              </TabsContent>
            </div>
          </Tabs>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-[var(--line)] px-5 py-3 text-[10px] text-fg-subtle">
          <span>{t('common.appName')} · {t('common.brandLatin')}</span>
          <span>{t('settings.footer', { version: SITE.version })}</span>
        </div>
      </SheetContent>
    </Sheet>
  )
}
