import { AdminViewBar } from '@/components/layout/AdminViewBar'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from './AppShell'
import { ownerNav } from './navigation'

export function OwnerLayout() {
  const { session } = useAuth()
  return (
    <AppShell
      nav={ownerNav}
      brand="GaragePilot"
      banner={session?.viewedByAdmin ? <AdminViewBar garageName={session.user.garageName} /> : null}
    />
  )
}
