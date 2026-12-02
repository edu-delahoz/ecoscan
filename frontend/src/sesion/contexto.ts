import { createContext, useContext } from 'react'
import type { ClienteAPI, RegistroEntrada, Rol, SesionEntrada } from '../api/ClienteAPI'

export interface Sesion {
  cliente: ClienteAPI
  token: string | null
  rol: Rol | null
  esAdministrador: boolean
  entrar: (datos: SesionEntrada) => Promise<void>
  registrarse: (datos: RegistroEntrada) => Promise<void>
  salir: () => void
}

export const ContextoSesion = createContext<Sesion | null>(null)

export function useSesion(): Sesion {
  const sesion = useContext(ContextoSesion)
  if (!sesion) throw new Error('useSesion debe usarse dentro de <ProveedorSesion>')
  return sesion
}
