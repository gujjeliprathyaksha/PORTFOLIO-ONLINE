import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { Spinner } from '../components/ui/UI.jsx'

export default function ProtectedRoute() {
  const { admin, initialLoading } = useAuth()
  const location = useLocation()

  if (initialLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-background" aria-live="polite">
        <Spinner size={32} />
      </main>
    )
  }
  if (!admin) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname + location.search }} />
  }
  if (admin.mustChangePassword && location.pathname !== '/admin/change-password') {
    return <Navigate to="/admin/change-password" replace />
  }
  return <Outlet />
}
