import { useAccount } from '@/store/account-store'
import { BackgroundLayer } from './BackgroundLayer'

export function AccountBackgroundLayer() {
  const { user } = useAccount()

  return <BackgroundLayer mediaAccountId={user?.id} />
}
