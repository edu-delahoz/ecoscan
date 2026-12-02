import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Aplicacion } from '../Aplicacion'
import { ProveedorSesion } from './ContextoSesion'
import { CLAVE_TOKEN } from './almacen'

function tokenDePrueba(rol: 'USUARIO' | 'ADMINISTRADOR' = 'USUARIO'): string {
  const codificar = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
  return `${codificar({ alg: 'HS256', typ: 'JWT' })}.${codificar({ sub: '7', rol, exp: Math.floor(Date.now() / 1000) + 3600 })}.firma`
}

function respuesta(estado: number, cuerpo: unknown): Response {
  return new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json' } })
}

/** Simula el backend: cada clave es «MÉTODO /ruta» y responde lo indicado. */
function simularAPI(respuestas: Record<string, Response>) {
  const fetchFalso = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const clave = `${init?.method ?? 'GET'} ${new URL(String(url)).pathname}`
    const r = respuestas[clave]
    if (!r) throw new Error(`Llamada no esperada: ${clave}`)
    return r
  })
  vi.stubGlobal('fetch', fetchFalso)
  return fetchFalso
}

function montar(ruta: string) {
  return render(
    <ProveedorSesion>
      <MemoryRouter initialEntries={[ruta]}>
        <Aplicacion />
      </MemoryRouter>
    </ProveedorSesion>,
  )
}

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

describe('sesión', () => {
  it('registro 201 inicia sesión y guarda el token', async () => {
    const token = tokenDePrueba()
    const fetchFalso = simularAPI({
      'POST /api/v1/auth/registro': respuesta(201, { id: 7, nombre: 'Juana', correo: 'juana@ecoscan.co', rol: 'USUARIO' }),
      'POST /api/v1/auth/sesion': respuesta(200, { token, tipo: 'bearer', rol: 'USUARIO' }),
    })
    montar('/registro')
    const u = userEvent.setup()
    await u.type(screen.getByLabelText('Nombre'), 'Juana')
    await u.type(screen.getByLabelText('Correo'), 'juana@ecoscan.co')
    await u.type(screen.getByLabelText('Clave'), 'Clave1234')
    await u.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    await waitFor(() => expect(localStorage.getItem(CLAVE_TOKEN)).toBe(token))
    expect(await screen.findByRole('heading', { name: 'Inicio' })).toBeInTheDocument()
    // Solo registro y sesión; la cabecera pide además el saldo (/perfil/ecopuntos).
    const deAutenticacion = fetchFalso.mock.calls.filter(([url]) => String(url).includes('/auth/'))
    expect(deAutenticacion).toHaveLength(2)
  })

  it('registro 409 muestra «correo ya registrado» y no guarda token', async () => {
    simularAPI({ 'POST /api/v1/auth/registro': respuesta(409, { detalle: 'Ya existe una cuenta con ese correo' }) })
    montar('/registro')
    const u = userEvent.setup()
    await u.type(screen.getByLabelText('Nombre'), 'Juana')
    await u.type(screen.getByLabelText('Correo'), 'juana@ecoscan.co')
    await u.type(screen.getByLabelText('Clave'), 'Clave1234')
    await u.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/correo ya registrado/i)
    expect(localStorage.getItem(CLAVE_TOKEN)).toBeNull()
  })

  it('401 al entrar muestra el error del backend', async () => {
    simularAPI({ 'POST /api/v1/auth/sesion': respuesta(401, { detalle: 'Correo o clave incorrectos' }) })
    montar('/entrar')
    const u = userEvent.setup()
    await u.type(screen.getByLabelText('Correo'), 'juana@ecoscan.co')
    await u.type(screen.getByLabelText('Clave'), 'malaclave')
    await u.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Correo o clave incorrectos')
    expect(localStorage.getItem(CLAVE_TOKEN)).toBeNull()
  })

  it('cerrar sesión borra el token y vuelve a /entrar', async () => {
    localStorage.setItem(CLAVE_TOKEN, tokenDePrueba())
    montar('/perfil')
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Salir' }))

    expect(localStorage.getItem(CLAVE_TOKEN)).toBeNull()
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
  })

  it('un token vencido no cuenta como sesión', async () => {
    const vencido = tokenDePrueba().split('.')
    vencido[1] = btoa(JSON.stringify({ sub: '7', rol: 'USUARIO', exp: 1 })).replace(/=+$/, '')
    localStorage.setItem(CLAVE_TOKEN, vencido.join('.'))
    montar('/')
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
  })
})
