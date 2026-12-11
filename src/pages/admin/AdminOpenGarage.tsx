import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { ErrorState } from '@/components/ui'
import { saveSession } from '@/lib/authStorage'
import { adminService } from '@/services/adminService'
import { ApiError } from '@/services/httpClient'

/**
 * Opened in a new tab from the admin garage lists. Asks the API for this
 * garage's admin-view session, keeps it in this tab only, and loads the
 * garage's own panel — no garage password needed. The API keeps that session
 * read-only, and it ends after 2 hours or when the tab is closed.
 */
export function AdminOpenGarage() {
  const { garageId = '' } = useParams()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    adminService
      .openGarageSession(garageId)
      .then((data) => {
        if (cancelled) return
        saveSession({
          token: data.token,
          expiresIn: data.expiresIn,
          expiresAt: data.expiresAt,
          user: data.user,
          subscription: data.subscription ?? null,
          access: data.access ?? null,
          viewedByAdmin: true,
        })
        // A full load, so the garage panel starts from this tab's new session.
        window.location.replace('/app')
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setError(cause instanceof ApiError ? cause.message : 'Could not open this garage panel.')
      })
    return () => {
      cancelled = true
    }
  }, [garageId])

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <ErrorState title="Could not open the garage panel" description={error} onRetry={() => window.location.reload()} />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 text-slate-600">
      <Loader2 className="h-6 w-6 animate-spin text-primary-600" />
      <p className="text-sm">Opening the garage panel…</p>
    </div>
  )
}
