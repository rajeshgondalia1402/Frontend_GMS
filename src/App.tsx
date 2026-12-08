import { useEffect } from 'react'
import { RouterProvider } from 'react-router-dom'
import { ToastProvider } from '@/components/ui'
import { AuthProvider } from '@/context/AuthContext'
import { AdminAuthProvider } from '@/context/AdminAuthContext'
import { router } from '@/routes'
import { trackPageView } from '@/lib/metaPixel'

export default function App() {
  // Meta Pixel page views for the public pages (a no-op without a pixel id).
  useEffect(() => {
    trackPageView(router.state.location.pathname)
    return router.subscribe((state) => trackPageView(state.location.pathname))
  }, [])

  return (
    <ToastProvider>
      <AuthProvider>
        {/* The platform admin's session sits alongside the garage owner's, so
            the shared shell can read whichever one it is running as. */}
        <AdminAuthProvider>
          <RouterProvider router={router} />
        </AdminAuthProvider>
      </AuthProvider>
    </ToastProvider>
  )
}
