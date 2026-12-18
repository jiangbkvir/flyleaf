import { AppProvider } from '@/store/app-store'
import { PublicHome } from './PublicHome'
import { PublicTools } from './PublicTools'
import { PublicProfileError, PublicProfileLoading } from './PublicPageStates'
import { usePublicProfile } from './use-public-profile'

export function PublicPage({
  slug,
  view = 'home',
}: {
  slug: string
  view?: 'home' | 'tools'
}) {
  const { data, error } = usePublicProfile(slug)

  if (error) {
    return <PublicProfileError error={error} />
  }

  if (!data) {
    return <PublicProfileLoading />
  }

  return (
    <AppProvider initialData={data.data} persist={false}>
      {view === 'tools' ? (
        <PublicTools data={data} slug={slug} />
      ) : (
        <PublicHome data={data} slug={slug} />
      )}
    </AppProvider>
  )
}
