import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { RUTA_ENTRAR, RUTA_INICIO, type Ruta } from '../rutas'
import { useSesion } from './contexto'

/** Aplica las reglas del catálogo (privada / soloAdmin) a una pantalla. */
export function RutaPrivada({ ruta, children }: { ruta: Ruta; children: ReactNode }) {
  const { token, esAdministrador } = useSesion()
  const ubicacion = useLocation()
  if (ruta.privada && !token) return <Navigate to={RUTA_ENTRAR} replace state={{ desde: ubicacion.pathname }} />
  if (ruta.soloAdmin && !esAdministrador) return <Navigate to={RUTA_INICIO} replace />
  return children
}
