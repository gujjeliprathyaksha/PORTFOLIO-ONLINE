import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function RoleRoute({ role = 'superadmin' }) {
  const { admin } = useAuth()
  if (admin?.role !== role) {
    return (
      <Navigate to="/admin/dashboard" replace />
    )
  }
  return <Outlet />
}
