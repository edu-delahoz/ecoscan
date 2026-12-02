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

const FICHA_PET = {
  productoId: 1, codigoQR: 'QR-001', nombreProducto: 'Botella plástica PET', descripcion: 'Botella de bebida de 600 ml',
  marca: 'Genérica', materialPrincipal: 'PET', categoriaId: 1, tipoResiduo: 'Aprovechables', condicionMaterial: 'RECICLABLE',
  colorCaneca: 'Blanca', instrucciones: ['Deposítala en la caneca blanca.'],
  recomendaciones: ['Vacíala, enjuágala y aplástala.', 'Separa la tapa.'], recomendacionGeneral: 'Deposítalo limpio y seco.',
}
const IDENTIFICADO = { estado: 'IDENTIFICADO', mensaje: 'Producto identificado.', ficha: FICHA_PET, puntosOtorgados: 10 }
const NO_REGISTRADO = { estado: 'NO_REGISTRADO', mensaje: 'El producto no está registrado en EcoScan.', ficha: null, puntosOtorgados: 0 }
const PUNTOS = [
  { id: 1, nombre: 'Punto Limpio Laureles', direccion: 'Circular 1 # 70-10', latitud: 6.2455, longitud: -75.59,
    horariosAtencion: 'L-S 8:00-18:00', categoriasAceptadas: [1, 2], distanciaKm: 0.98 },
]

type Respuesta = unknown | Error
interface Llamada { clave: string; url: URL; cuerpo: Record<string, string> | null }

/** Simula el backend: cada clave «MÉTODO /ruta» responde, en orden, la lista dada (un Error = sin red). */
function simularAPI(respuestas: Record<string, Respuesta[]>) {
  const llamadas: Llamada[] = []
  vi.stubGlobal('fetch', vi.fn(async (entrada: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(entrada))
    const clave = `${init?.method ?? 'GET'} ${url.pathname.replace('/api/v1', '')}`
    // La cabecera pide el saldo por su cuenta: solo se registran las llamadas que la prueba simula.
    if (clave in respuestas) llamadas.push({ clave, url, cuerpo: init?.body ? JSON.parse(String(init.body)) : null })
    const siguiente = respuestas[clave]?.shift()
    if (siguiente === undefined) throw new Error(`Llamada no esperada: ${clave}`)
    if (siguiente instanceof Error) throw siguiente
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
      <MemoryRouter initialEntries={['/']}>
        <Aplicacion />
      </MemoryRouter>
    </ProveedorSesion>,
  )
}

async function escribirCodigo(usuario: ReturnType<typeof userEvent.setup>, codigo: string) {
  await usuario.click(await screen.findByRole('button', { name: 'Escribir el código' }))
  await usuario.type(screen.getByLabelText('Código del QR'), codigo)
  await usuario.click(screen.getByRole('button', { name: 'Ver ficha' }))
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(CLAVE_TOKEN, tokenDePrueba())
})
afterEach(() => vi.unstubAllGlobals())

describe('escaneo y ficha del residuo', () => {
  it('desde Inicio se puede abrir la cámara o escribir el código', async () => {
    simularAPI({})
    montar()
    expect(await screen.findByRole('button', { name: 'Abrir cámara' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Escribir el código' })).toBeInTheDocument()
  })

  it('un código leído hace POST /escaneos con un idOperacion y pinta la ficha', async () => {
    const llamadas = simularAPI({ 'POST /escaneos': [IDENTIFICADO] })
    const usuario = userEvent.setup()
    montar()
    await escribirCodigo(usuario, 'QR-001')

    const ficha = await screen.findByRole('article', { name: 'Botella plástica PET' })
    expect(llamadas[0].cuerpo?.codigoLeido).toBe('QR-001')
    expect(llamadas[0].cuerpo?.idOperacion.length).toBeGreaterThanOrEqual(8)
    expect(within(ficha).getByText('Aprovechables')).toBeInTheDocument()
    expect(within(ficha).getByText('Reciclable')).toBeInTheDocument()
    expect(within(ficha).getByText('Caneca blanca')).toBeInTheDocument()
    const disposicion = within(ficha).getByRole('region', { name: 'Cómo desecharlo' })
    expect(within(disposicion).getByText('Deposítala en la caneca blanca.')).toBeInTheDocument()
    const preparacion = within(ficha).getByRole('region', { name: 'Antes de desecharlo' })
    expect(within(preparacion).getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByRole('status')).toHaveTextContent('+10 EcoPuntos')
  })

  it('un código repetido muestra la ficha sin anunciar puntos', async () => {
    simularAPI({ 'POST /escaneos': [{ ...IDENTIFICADO, puntosOtorgados: 0 }] })
    const usuario = userEvent.setup()
    montar()
    await escribirCodigo(usuario, 'QR-001')
    await screen.findByRole('article', { name: 'Botella plástica PET' })
    expect(screen.queryByText(/\+\d+ EcoPuntos/)).not.toBeInTheDocument()
  })

  it('NO_REGISTRADO avisa (FT-03) y deja seguir escaneando con otro idOperacion', async () => {
    const llamadas = simularAPI({ 'POST /escaneos': [NO_REGISTRADO, IDENTIFICADO] })
    const usuario = userEvent.setup()
    montar()
    await escribirCodigo(usuario, 'NO-EXISTE')

    expect(await screen.findByRole('alert')).toHaveTextContent('El producto no está registrado en EcoScan.')
    await usuario.click(screen.getByRole('button', { name: 'Escanear otro' }))
    await escribirCodigo(usuario, 'QR-001')
    await screen.findByRole('article', { name: 'Botella plástica PET' })
    expect(llamadas[1].cuerpo?.idOperacion).not.toBe(llamadas[0].cuerpo?.idOperacion)
  })

  it('sin red ofrece reintentar con el mismo idOperacion (no duplica puntos)', async () => {
    const llamadas = simularAPI({ 'POST /escaneos': [new TypeError('Failed to fetch'), IDENTIFICADO] })
    const usuario = userEvent.setup()
    montar()
    await escribirCodigo(usuario, 'QR-001')

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo conectar')
    await usuario.click(screen.getByRole('button', { name: 'Reintentar' }))
    await screen.findByRole('article', { name: 'Botella plástica PET' })
    expect(llamadas).toHaveLength(2)
    expect(llamadas[1].cuerpo).toEqual(llamadas[0].cuerpo)
  })

  it('los puntos recomendados usan la ubicación del usuario', async () => {
    simularUbicacion({ latitude: 6.25, longitude: -75.58 })
    const llamadas = simularAPI({ 'POST /escaneos': [IDENTIFICADO], 'GET /productos/1/puntos-reciclaje': [PUNTOS] })
    const usuario = userEvent.setup()
    montar()
    await escribirCodigo(usuario, 'QR-001')
    await usuario.click(await screen.findByRole('button', { name: 'Ver puntos de reciclaje cercanos' }))

    const lista = await screen.findByRole('list', { name: 'Puntos de reciclaje cercanos' })
    expect(within(lista).getByText('Punto Limpio Laureles')).toBeInTheDocument()
    expect(within(lista).getByText(/0[.,]98 km/)).toBeInTheDocument()
    const consulta = llamadas.find((l) => l.clave === 'GET /productos/1/puntos-reciclaje')!.url.searchParams
    expect(consulta.get('latitud')).toBe('6.25')
    expect(consulta.get('longitud')).toBe('-75.58')
  })

  it('sin permiso de ubicación usa el centro de Medellín y lo avisa', async () => {
    simularUbicacion('denegada')
    const llamadas = simularAPI({ 'POST /escaneos': [IDENTIFICADO], 'GET /productos/1/puntos-reciclaje': [PUNTOS] })
    const usuario = userEvent.setup()
    montar()
    await escribirCodigo(usuario, 'QR-001')
    await usuario.click(await screen.findByRole('button', { name: 'Ver puntos de reciclaje cercanos' }))

    expect(await screen.findByText(/centro de Medellín/)).toBeInTheDocument()
    await waitFor(() => expect(llamadas.some((l) => l.clave === 'GET /productos/1/puntos-reciclaje')).toBe(true))
    const consulta = llamadas.find((l) => l.clave === 'GET /productos/1/puntos-reciclaje')!.url.searchParams
    expect(consulta.get('latitud')).toBe('6.2442')
    expect(consulta.get('longitud')).toBe('-75.5812')
  })
})
