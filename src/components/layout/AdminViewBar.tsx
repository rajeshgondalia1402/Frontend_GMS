import { Eye, X } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

/**
 * Pinned over a garage panel that a platform admin opened from the admin
 * panel: whose garage this is, that it is view only, and the way out.
 */
export function AdminViewBar({ garageName }: { garageName: string }) {
  const { logout } = useAuth()

  const exit = () => {
    logout()
    // Opened in a tab of its own from the admin panel; close it, or go back.
    window.close()
    window.location.replace('/admin/garages')
  }

  return (
    <div className="sticky top-0 z-40 bg-violet-700 text-white shadow-md lg:ml-60 print:hidden">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2 text-sm sm:px-6">
        <Eye className="h-4 w-4 shrink-0" />
        <p className="min-w-0 flex-1 truncate">
          <span className="font-semibold">Admin view</span>
          <span className="opacity-80"> · {garageName} · view only</span>
        </p>
        <button
          type="button"
          onClick={exit}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/15 px-3 py-1 font-medium hover:bg-white/25"
        >
          <X className="h-4 w-4" /> Exit
        </button>
      </div>
    </div>
  )
}
