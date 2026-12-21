import { Navigate, useLocation } from 'react-router-dom'
import { sesionActiva } from '../data/admin.js'

/**
 * Guard de ruta: deja pasar solo si hay sesión de administrador activa.
 * Si no, redirige a /admin/login conservando a dónde quería ir.
 */
export default function RequireAuth({ children }) {
  const location = useLocation()
  if (!sesionActiva()) {
    return <Navigate to="/admin/login" state={{ desde: location.pathname }} replace />
  }
  return children
}
