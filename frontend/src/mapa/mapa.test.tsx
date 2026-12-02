import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Aplicacion } from '../Aplicacion'
import { ProveedorSesion } from '../sesion/ContextoSesion'
import { CLAVE_TOKEN } from '../sesion/almacen'

function tokenDePrueba(): string {
  const codificar = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
  return `${codificar({ alg: 'HS256', typ: 'JWT' })}.${codificar({ sub: '7', rol: 'USUARIO', exp: Math.floor(Date.now() / 1000) + 3600 })}.firma`
}

const LAURELES = { id: 1, nombre: 'Punto Limpio Laureles', direccion: 'Circular 1 # 70-10', latitud: 6.2455, longitud: -75.59,
  horariosAtencion: 'L-S 8:00-18:00', categoriasAceptadas: [1, 2] }
const POBLADO = { id: 2, nombre: 'Estación de Reciclaje El Poblado', direccion: 'Cra 43A # 10-50', latitud: 6.2088, longitud: -75.5674,
  horariosAtencion: 'L-V 7:00-17:00', categoriasAceptadas: [1, 2, 3] }
const TODOS = [LAURELES, POBLADO]
const CERCANOS = [{ ...LAURELES, distanciaKm: 1.18 }]

interface Llamada { clave: string; url: URL }

/** Simula el backend: cada clave «MÉTODO /ruta» responde, en orden, la lista dada. */
function simularAPI(respuestas: Record<string, unknown[]>) {
  const llamadas: Llamada[] = []
  vi.stubGlobal('fetch', vi.fn(async (entrada: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(entrada))
    const clave = `${init?.method ?? 'GET'} ${url.pathname.replace('/api/v1', '')}`
    llamadas.push({ clave, url })
    const siguiente = respuestas[clave]?.shift()
    if (siguiente === undefined) throw new Error(`Llamada no esperada: ${clave}`)
    return new Response(JSON.stringify(siguiente), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }))
  return llamadas
}

function simularUbicacion(resultado: { latitude: number; longitude: number } | 'denegada') {
  const getCurrentPosition = vi.fn((exito: PositionCallback, error?: PositionErrorCallback | null) => {
    if (resultado === 'denegada') error?.({ code: 1, message: 'denegada' } as GeolocationPositionError)
    else exito({ coords: resultado } as GeolocationPosition)
  })
  Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition }, configurable: true })
}

function montar() {
  render(
    <ProveedorSesion>
      <MemoryRouter initialEntries={['/mapa']}>
        <Aplicacion />
      </MemoryRouter>
    </ProveedorSesion>,
  )
}

const cercanas = (llamadas: Llamada[]) => llamadas.filter((l) => l.clave === 'GET /puntos-reciclaje/cercanos')

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(CLAVE_TOKEN, tokenDePrueba())
})
afterEach(() => vi.unstubAllGlobals())

describe('mapa de puntos de reciclaje', () => {
  it('con ubicación pide los cercanos a esa posición y los lista con su distancia', async () => {
    simularUbicacion({ latitude: 6.25, longitude: -75.58 })
    const llamadas = simularAPI({ 'GET /puntos-reciclaje': [TODOS], 'GET /puntos-reciclaje/cercanos': [CERCANOS] })
    montar()

    const lista = await screen.findByRole('list', { name: 'Puntos de reciclaje cercanos' })
    expect(within(lista).getByText('Punto Limpio Laureles')).toBeInTheDocument()
    expect(within(lista).getByText('1,18 km')).toBeInTheDocument()
    const consulta = cercanas(llamadas)[0].url.searchParams
    expect([consulta.get('latitud'), consulta.get('longitud'), consulta.get('radioKm')]).toEqual(['6.25', '-75.58', '3'])
    expect(screen.queryByText(/centro de Medellín/)).not.toBeInTheDocument()
  })

  it('muestra todos los puntos como marcadores sobre OpenStreetMap con su atribución', async () => {
    simularUbicacion({ latitude: 6.25, longitude: -75.58 })
    simularAPI({ 'GET /puntos-reciclaje': [TODOS], 'GET /puntos-reciclaje/cercanos': [CERCANOS] })
    montar()

    const mapa = await screen.findByRole('region', { name: 'Mapa de puntos de reciclaje' })
    expect(await within(mapa).findByRole('button', { name: 'Estación de Reciclaje El Poblado' })).toBeInTheDocument()
    expect(within(mapa).getByRole('button', { name: 'Punto Limpio Laureles' })).toBeInTheDocument()
    expect(within(mapa).getByRole('link', { name: 'OpenStreetMap' })).toBeInTheDocument()
  })

  it('sin permiso de ubicación usa el centro de Medellín y lo avisa', async () => {
    simularUbicacion('denegada')
    const llamadas = simularAPI({ 'GET /puntos-reciclaje': [TODOS], 'GET /puntos-reciclaje/cercanos': [CERCANOS] })
    montar()

    expect(await screen.findByText(/Usamos el centro de Medellín/)).toBeInTheDocument()
    await waitFor(() => expect(cercanas(llamadas)).toHaveLength(1))
    const consulta = cercanas(llamadas)[0].url.searchParams
    expect([consulta.get('latitud'), consulta.get('longitud')]).toEqual(['6.2442', '-75.5812'])
  })

  it('cambiar el radio vuelve a pedir los cercanos y avisa si no hay ninguno', async () => {
    simularUbicacion({ latitude: 6.25, longitude: -75.58 })
    const llamadas = simularAPI({ 'GET /puntos-reciclaje': [TODOS], 'GET /puntos-reciclaje/cercanos': [CERCANOS, []] })
    const usuario = userEvent.setup()
    montar()

    await screen.findByRole('list', { name: 'Puntos de reciclaje cercanos' })
    await usuario.click(screen.getByRole('radio', { name: '1 km' }))
    expect(await screen.findByText('No hay puntos de reciclaje a menos de 1 km.')).toBeInTheDocument()
    expect(cercanas(llamadas)[1].url.searchParams.get('radioKm')).toBe('1')
  })

  it('tocar un marcador abre el detalle del punto con «Cómo llegar»', async () => {
    simularUbicacion({ latitude: 6.25, longitude: -75.58 })
    const llamadas = simularAPI({
      'GET /puntos-reciclaje': [TODOS], 'GET /puntos-reciclaje/cercanos': [CERCANOS], 'GET /puntos-reciclaje/2': [POBLADO],
    })
    const usuario = userEvent.setup()
    montar()

    const mapa = await screen.findByRole('region', { name: 'Mapa de puntos de reciclaje' })
    await usuario.click(await within(mapa).findByRole('button', { name: 'Estación de Reciclaje El Poblado' }))

    const detalle = await screen.findByRole('article', { name: 'Estación de Reciclaje El Poblado' })
    expect(llamadas.some((l) => l.clave === 'GET /puntos-reciclaje/2')).toBe(true)
    expect(within(detalle).getByText('Cra 43A # 10-50')).toBeInTheDocument()
    expect(within(detalle).getByText('L-V 7:00-17:00')).toBeInTheDocument()
    expect(within(detalle).getByText('Orgánicos aprovechables')).toBeInTheDocument()
    expect(within(detalle).getByRole('link', { name: 'Cómo llegar' })).toHaveAttribute(
      'href', 'https://www.google.com/maps/dir/?api=1&destination=6.2088,-75.5674')

    await usuario.click(within(detalle).getByRole('button', { name: 'Cerrar' }))
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
  })

  it('tocar un punto de la lista también abre su detalle', async () => {
    simularUbicacion({ latitude: 6.25, longitude: -75.58 })
    simularAPI({ 'GET /puntos-reciclaje': [TODOS], 'GET /puntos-reciclaje/cercanos': [CERCANOS], 'GET /puntos-reciclaje/1': [LAURELES] })
    const usuario = userEvent.setup()
    montar()

    const lista = await screen.findByRole('list', { name: 'Puntos de reciclaje cercanos' })
    await usuario.click(within(lista).getByRole('button', { name: /Punto Limpio Laureles/ }))
    const detalle = await screen.findByRole('article', { name: 'Punto Limpio Laureles' })
    expect(within(detalle).getByText('Aprovechables')).toBeInTheDocument()
  })
})
