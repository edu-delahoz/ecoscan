/** Guarda el token en localStorage (puede fallar en modo privado: nunca rompe la app) y lee el rol del JWT. */
import type { Rol } from '../api/ClienteAPI'

export const CLAVE_TOKEN = 'ecoscan.token'
// Copia en memoria para cuando localStorage no está disponible.
let enMemoria: string | null = null

export function leerToken(): string | null {
  try {
    return localStorage.getItem(CLAVE_TOKEN)
  } catch {
    return enMemoria
  }
}

export function guardarToken(token: string): void {
  enMemoria = token
  try {
    localStorage.setItem(CLAVE_TOKEN, token)
  } catch {
    // sin almacenamiento la sesión dura lo que la pestaña
  }
}

export function borrarToken(): void {
  enMemoria = null
  try {
    localStorage.removeItem(CLAVE_TOKEN)
  } catch {
    // nada que borrar
  }
}

export interface DatosToken { usuarioId: number; rol: Rol; venceEn: number }

/** Decodifica la carga del JWT (sin verificar la firma: eso lo hace el backend). Devuelve null si es inválido o venció. */
export function leerDatosToken(token: string | null, ahora = Date.now()): DatosToken | null {
  if (!token) return null
  try {
    const carga = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const datos = JSON.parse(atob(carga.padEnd(carga.length + ((4 - (carga.length % 4)) % 4), '=')))
    if (datos.rol !== 'USUARIO' && datos.rol !== 'ADMINISTRADOR') return null
    if (typeof datos.exp !== 'number' || datos.exp * 1000 <= ahora) return null
    return { usuarioId: Number(datos.sub), rol: datos.rol, venceEn: datos.exp * 1000 }
  } catch {
    return null
  }
}
