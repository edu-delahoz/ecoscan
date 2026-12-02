import { type APIRequestContext, type Page } from '@playwright/test'

export const URL_API = process.env.VITE_URL_API ?? 'http://localhost:8287'
export const CLAVE_TOKEN = 'ecoscan.token'
export const ADMIN = { correo: 'admin@ecoscan.co', clave: 'Admin123*' }

export function correoUnico(prefijo = 'ciudadano'): string {
  return `${prefijo}.${Date.now()}.${Math.floor(Math.random() * 1e6)}@ecoscan.co`
}

async function obtenerToken(request: APIRequestContext, correo: string, clave: string): Promise<string> {
  const respuesta = await request.post(`${URL_API}/api/v1/auth/sesion`, { data: { correo, clave } })
  if (!respuesta.ok()) throw new Error(`No se pudo iniciar sesión (${respuesta.status()})`)
  return (await respuesta.json()).token
}

/** Deja la página con sesión iniciada (token en localStorage) antes de cargar la app. */
export async function entrarComo(page: Page, request: APIRequestContext, rol: 'admin' | 'ciudadano') {
  let { correo, clave } = ADMIN
  if (rol === 'ciudadano') {
    correo = correoUnico()
    clave = 'Clave1234'
    const registro = await request.post(`${URL_API}/api/v1/auth/registro`, { data: { nombre: 'Ciudadana', correo, clave } })
    if (registro.status() !== 201) throw new Error(`Registro falló (${registro.status()})`)
  }
  const token = await obtenerToken(request, correo, clave)
  await page.addInitScript(([clave, valor]) => localStorage.setItem(clave, valor), [CLAVE_TOKEN, token])
}
