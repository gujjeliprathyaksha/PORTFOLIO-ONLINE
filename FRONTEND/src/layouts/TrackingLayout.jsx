import { Outlet } from 'react-router-dom'
import { usePublicTracking } from '../hooks/usePublicTracking.js'

export default function TrackingLayout() {
  usePublicTracking()
  return <Outlet />
}
