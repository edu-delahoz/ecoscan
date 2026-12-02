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

const PERFIL = { id: 7, nombre: 'Ana Gómez', correo: 'ana@ecoscan.co', rol: 'USUARIO', fechaRegistro: '2026-11-20T10:00:00', ecoPuntos: 20 }
const ECOPUNTOS = { saldo: 20, movimientos: [
  { cantidad: 10, motivo: 'Escaneo de producto', productoId: 2, fechaHora: '2026-12-02T09:30:00' },
  { cantidad: 10, motivo: 'Escaneo de producto', productoId: 1, fechaHora: '2026-12-01T15:05:00' },
] }
const PROGRESO = { totalEscaneos: 3, productosDistintos: 2, tieneProgreso: true, mensaje: null,
  escaneosPorCategoria: { Aprovechables: 2, 'Aprovechables reutilizables': 1 } }
const HISTORIAL = [
  { codigoLeido: 'QR-002', productoId: 2, fechaHora: '2026-12-02T09:30:00' },
  { codigoLeido: 'QR-001', productoId: 1, fechaHora: '2026-12-01T15:05:00' },
  { codigoLeido: 'QR-001', productoId: 1, fechaHora: '2026-12-01T15:06:00' },
]
const VACIO = {
  perfil: { ...PERFIL, ecoPuntos: 0 }, ecoPuntos: { saldo: 0, movimientos: [] },
  progreso: { totalEscaneos: 0, productosDistintos: 0, escaneosPorCategoria: {}, tieneProgreso: false, mensaje: 'Aún no registras progreso' },
  historial: [],
}

class FalloAPI { constructor(readonly estado: number, readonly detalle: string) {} }

interface Llamada { clave: string; url: URL }

/** Simula el backend: cada clave «MÉTODO /ruta» responde con la lista dada (el último valor se repite). */
function simularAPI(respuestas: Record<string, unknown[]>) {
  const llamadas: Llamada[] = []
  vi.stubGlobal('fetch', vi.fn(async (entrada: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(entrada))
    const clave = `${init?.method ?? 'GET'} ${url.pathname.replace('/api/v1', '')}`
    llamadas.push({ clave, url })
    const cola = respuestas[clave]
    if (!cola?.length) throw new Error(`Llamada no esperada: ${clave}`)
    const siguiente = cola.length > 1 ? cola.shift() : cola[0]
    if (siguiente instanceof FalloAPI) return new Response(JSON.stringify({ detalle: siguiente.detalle }), { status: siguiente.estado })
    return new Response(JSON.stringify(siguiente), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }))
  return llamadas
}

function montar(ruta = '/perfil') {
  render(
    <ProveedorSesion>
      <MemoryRouter initialEntries={[ruta]}>
        <Aplicacion />
      </MemoryRouter>
    </ProveedorSesion>,
  )
}

const conDatos = () => ({
  'GET /perfil': [PERFIL], 'GET /perfil/ecopuntos': [ECOPUNTOS], 'GET /perfil/progreso': [PROGRESO], 'GET /perfil/historial': [HISTORIAL],
})

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(CLAVE_TOKEN, tokenDePrueba())
})
afterEach(() => vi.unstubAllGlobals())

describe('perfil y EcoPuntos', () => {
  it('muestra nombre, correo y el saldo de EcoPuntos en grande', async () => {
    simularAPI(conDatos())
    montar()

    expect(await screen.findByText('Ana Gómez')).toBeInTheDocument()
    expect(screen.getByText('ana@ecoscan.co')).toBeInTheDocument()
    const saldo = screen.getByRole('region', { name: 'Mis EcoPuntos' })
    expect(within(saldo).getByText('20')).toHaveClass('saldo-grande')
  })

  it('lista el historial de escaneos con fecha y los puntos ganados', async () => {
    simularAPI(conDatos())
    montar()

    const historial = await screen.findByRole('list', { name: 'Historial de escaneos' })
    const filas = await within(historial).findAllByRole('listitem')
    expect(filas).toHaveLength(3)
    expect(filas[0]).toHaveTextContent('QR-002')
    expect(filas[0]).toHaveTextContent('2 dic 2026')
    expect(filas[0]).toHaveTextContent('+10')
    // El segundo escaneo de QR-001 el mismo día no da puntos.
    expect(filas[2]).toHaveTextContent('Sin puntos')
    expect(screen.getByText('3 escaneos')).toBeInTheDocument()
  })

  it('sin escaneos avisa que el historial y el progreso están vacíos', async () => {
    simularAPI({ 'GET /perfil': [VACIO.perfil], 'GET /perfil/ecopuntos': [VACIO.ecoPuntos],
      'GET /perfil/progreso': [VACIO.progreso], 'GET /perfil/historial': [VACIO.historial] })
    montar()

    expect(await screen.findByText('Aún no has escaneado productos.')).toBeInTheDocument()
    expect(screen.getByText('Aún no registras progreso')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Mis EcoPuntos' })).getByText('0')).toBeInTheDocument()
  })

  it('muestra el progreso por categoría con barras etiquetadas con el número', async () => {
    simularAPI(conDatos())
    montar()

    const progreso = await screen.findByRole('region', { name: 'Mi progreso' })
    const barras = await within(progreso).findAllByRole('meter')
    expect(barras).toHaveLength(2)
    const aprovechables = within(progreso).getByRole('meter', { name: 'Aprovechables: 2 escaneos' })
    expect(aprovechables).toHaveAttribute('aria-valuenow', '2')
    expect(aprovechables).toHaveAttribute('aria-valuemax', '3')
    expect(within(progreso).getByRole('meter', { name: 'Aprovechables reutilizables: 1 escaneo' })).toBeInTheDocument()
    expect(within(progreso).getByText('2 productos distintos')).toBeInTheDocument()
  })

  it('si la API falla avisa con el mensaje y permite reintentar', async () => {
    simularAPI({ ...conDatos(), 'GET /perfil': [new FalloAPI(500, 'Servidor caído'), PERFIL] })
    montar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Servidor caído')
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('Ana Gómez')).toBeInTheDocument()
  })
})

describe('saldo en la cabecera', () => {
  it('muestra el saldo real leído de /perfil/ecopuntos', async () => {
    simularAPI({ 'GET /perfil/ecopuntos': [ECOPUNTOS] })
    montar('/')

    const cabecera = screen.getByRole('banner')
    await waitFor(() => expect(within(cabecera).getByLabelText('Saldo de EcoPuntos')).toHaveTextContent('20 EcoPuntos'))
  })

  it('se refresca tras un escaneo que da puntos', async () => {
    const FICHA = { productoId: 1, codigoQR: 'QR-001', nombreProducto: 'Botella plástica PET', descripcion: 'Botella', marca: 'Genérica',
      materialPrincipal: 'PET', categoriaId: 1, tipoResiduo: 'Aprovechables', condicionMaterial: 'RECICLABLE', colorCaneca: 'Blanca',
      instrucciones: [], recomendaciones: [], recomendacionGeneral: '' }
    const llamadas = simularAPI({
      'GET /perfil/ecopuntos': [{ saldo: 0, movimientos: [] }, { saldo: 10, movimientos: [] }],
      'POST /escaneos': [{ estado: 'IDENTIFICADO', mensaje: '', ficha: FICHA, puntosOtorgados: 10 }],
    })
    montar('/')

    const saldo = within(screen.getByRole('banner')).getByLabelText('Saldo de EcoPuntos')
    await waitFor(() => expect(saldo).toHaveTextContent('0 EcoPuntos'))
    await userEvent.click(screen.getByRole('button', { name: 'Escribir el código' }))
    await userEvent.type(screen.getByLabelText('Código del QR'), 'QR-001')
    await userEvent.click(screen.getByRole('button', { name: 'Ver ficha' }))

    await waitFor(() => expect(saldo).toHaveTextContent('10 EcoPuntos'))
    expect(llamadas.filter((l) => l.clave === 'GET /perfil/ecopuntos')).toHaveLength(2)
  })
})
