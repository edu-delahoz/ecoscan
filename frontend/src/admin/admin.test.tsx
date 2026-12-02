import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Aplicacion } from '../Aplicacion'
import { ProveedorSesion } from '../sesion/ContextoSesion'
import { CLAVE_TOKEN } from '../sesion/almacen'

function tokenDePrueba(rol: 'USUARIO' | 'ADMINISTRADOR'): string {
  const codificar = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
  return `${codificar({ alg: 'HS256', typ: 'JWT' })}.${codificar({ sub: '1', rol, exp: Math.floor(Date.now() / 1000) + 3600 })}.firma`
}

const CATEGORIAS = [
  { id: 1, nombre: 'Aprovechables', descripcion: '', colorCaneca: 'Blanca', condicion: 'RECICLABLE' },
  { id: 3, nombre: 'Orgánicos aprovechables', descripcion: '', colorCaneca: 'Verde', condicion: 'COMPOSTABLE' },
]
const BOTELLA = { id: 1, nombre: 'Botella plástica PET', descripcion: 'Botella de 600 ml', marca: 'Genérica',
  materialPrincipal: 'PET', categoriaId: 1, codigoQR: 'QR-001' }
const FRASCO = { id: 2, nombre: 'Frasco de vidrio', descripcion: 'Frasco', marca: 'Genérica',
  materialPrincipal: 'Vidrio', categoriaId: 1, codigoQR: 'QR-002' }
const LAVAR = { id: 5, productoId: 1, descripcion: 'Enjuágala antes de botarla', tipoDisposicion: 'PREPARACION' }
const LAURELES = { id: 1, nombre: 'Punto Limpio Laureles', direccion: 'Circular 1 # 70-10', latitud: 6.2455, longitud: -75.59,
  horariosAtencion: 'L-S 8:00-18:00', categoriasAceptadas: [1] }

type Respuesta = unknown | { estado: number; cuerpo: unknown }
interface Llamada { clave: string; url: URL; cuerpo: unknown }

/** Simula el backend: cada clave «MÉTODO /ruta» responde, en orden, la lista dada ({estado, cuerpo} para errores). */
function simularAPI(respuestas: Record<string, Respuesta[]>) {
  const llamadas: Llamada[] = []
  const porDefecto: Record<string, Respuesta[]> = { 'GET /perfil/ecopuntos': [{ saldo: 0, movimientos: [] }] }
  vi.stubGlobal('fetch', vi.fn(async (entrada: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(entrada))
    const clave = `${init?.method ?? 'GET'} ${url.pathname.replace('/api/v1', '')}`
    llamadas.push({ clave, url, cuerpo: init?.body ? JSON.parse(String(init.body)) : undefined })
    const siguiente = respuestas[clave]?.shift() ?? porDefecto[clave]?.[0]
    if (siguiente === undefined) throw new Error(`Llamada no esperada: ${clave}`)
    const conEstado = typeof siguiente === 'object' && siguiente !== null && 'estado' in siguiente
    const { estado, cuerpo } = conEstado ? siguiente as { estado: number; cuerpo: unknown } : { estado: 200, cuerpo: siguiente }
    return new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json' } })
  }))
  return llamadas
}

const de = (llamadas: Llamada[], clave: string) => llamadas.filter((l) => l.clave === clave)

function montar(ruta = '/admin') {
  render(
    <ProveedorSesion>
      <MemoryRouter initialEntries={[ruta]}>
        <Aplicacion />
      </MemoryRouter>
    </ProveedorSesion>,
  )
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(CLAVE_TOKEN, tokenDePrueba('ADMINISTRADOR'))
})
afterEach(() => vi.unstubAllGlobals())

describe('pestaña Admin', () => {
  it('el administrador la ve en la barra inferior', async () => {
    simularAPI({ 'GET /admin/productos': [[]], 'GET /categorias': [CATEGORIAS] })
    montar()
    const barra = screen.getByRole('navigation', { name: 'Secciones' })
    expect(within(barra).getByRole('link', { name: /Admin/ })).toHaveAttribute('href', '/admin')
  })

  it('el ciudadano no la ve', () => {
    localStorage.setItem(CLAVE_TOKEN, tokenDePrueba('USUARIO'))
    simularAPI({ 'GET /perfil': [{ id: 1, nombre: 'Ana', correo: 'a@b.co', rol: 'USUARIO', fechaRegistro: '2026-01-01', ecoPuntos: 0 }] })
    montar('/perfil')
    const barra = screen.getByRole('navigation', { name: 'Secciones' })
    expect(within(barra).queryByRole('link', { name: /Admin/ })).not.toBeInTheDocument()
  })
})

describe('gestión de productos', () => {
  it('lista los productos y busca por nombre o código', async () => {
    const llamadas = simularAPI({ 'GET /admin/productos': [[BOTELLA, FRASCO], [BOTELLA]], 'GET /categorias': [CATEGORIAS] })
    montar()
    const lista = await screen.findByRole('list', { name: 'Productos' })
    expect(within(lista).getAllByRole('listitem')).toHaveLength(2)
    expect(within(lista).getByText('QR-002')).toBeInTheDocument()

    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar producto' }), 'pet')
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    await waitFor(() => expect(within(lista).getAllByRole('listitem')).toHaveLength(1))
    expect(de(llamadas, 'GET /admin/productos')[1].url.searchParams.get('busqueda')).toBe('pet')
  })

  it('no envía un producto con campos vacíos', async () => {
    const llamadas = simularAPI({ 'GET /admin/productos': [[]], 'GET /categorias': [CATEGORIAS] })
    montar()
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo producto' }))
    const formulario = screen.getByRole('form', { name: 'Nuevo producto' })
    await userEvent.type(within(formulario).getByLabelText('Nombre'), 'Lata')
    await userEvent.click(within(formulario).getByRole('button', { name: 'Guardar producto' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Completa todos los campos')
    expect(de(llamadas, 'POST /admin/productos')).toHaveLength(0)
  })

  it('avisa si el código QR ya está asociado a otro producto (409)', async () => {
    simularAPI({
      'GET /admin/productos': [[BOTELLA]], 'GET /categorias': [CATEGORIAS],
      'POST /admin/productos': [{ estado: 409, cuerpo: { detalle: 'El código QR-001 ya está asociado a otro producto' } }],
    })
    montar()
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo producto' }))
    const formulario = screen.getByRole('form', { name: 'Nuevo producto' })
    await llenarProducto(formulario, { codigo: 'QR-001' })
    await userEvent.click(within(formulario).getByRole('button', { name: 'Guardar producto' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('ya está asociado a otro producto')
    expect(screen.getByRole('form', { name: 'Nuevo producto' })).toBeInTheDocument()
  })

  it('crea un producto con la categoría elegida, muestra su QR y deja añadir instrucciones', async () => {
    const creado = { ...BOTELLA, id: 9, nombre: 'Lata de aluminio', codigoQR: 'QR-DEMO-1', categoriaId: 3 }
    const llamadas = simularAPI({
      'GET /admin/productos': [[], [creado]], 'GET /categorias': [CATEGORIAS],
      'POST /admin/productos': [{ estado: 201, cuerpo: creado }],
      'GET /productos/9/instrucciones': [[]],
      'POST /admin/productos/9/instrucciones': [{ estado: 201, cuerpo: { id: 20, productoId: 9, descripcion: 'Aplástala', tipoDisposicion: 'PREPARACION' } }],
    })
    montar()
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo producto' }))
    const formulario = screen.getByRole('form', { name: 'Nuevo producto' })
    await llenarProducto(formulario, { codigo: 'QR-DEMO-1', nombre: 'Lata de aluminio', categoria: 'Orgánicos aprovechables' })
    await userEvent.click(within(formulario).getByRole('button', { name: 'Guardar producto' }))

    expect(await screen.findByRole('img', { name: 'QR de QR-DEMO-1' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Imprimir QR' })).toBeInTheDocument()
    expect(de(llamadas, 'POST /admin/productos')[0].cuerpo).toMatchObject({ codigoQR: 'QR-DEMO-1', categoriaId: 3, nombre: 'Lata de aluminio' })

    const instrucciones = screen.getByRole('region', { name: 'Instrucciones' })
    await userEvent.type(within(instrucciones).getByLabelText('Nueva instrucción'), 'Aplástala')
    await userEvent.selectOptions(within(instrucciones).getByLabelText('Tipo'), 'PREPARACION')
    await userEvent.click(within(instrucciones).getByRole('button', { name: 'Añadir instrucción' }))
    expect(await within(instrucciones).findByText('Aplástala')).toBeInTheDocument()
    expect(de(llamadas, 'POST /admin/productos/9/instrucciones')[0].cuerpo).toEqual({ descripcion: 'Aplástala', tipoDisposicion: 'PREPARACION' })
  })

  it('edita un producto sin tocar su código y edita una instrucción', async () => {
    const llamadas = simularAPI({
      'GET /admin/productos': [[BOTELLA], [BOTELLA]], 'GET /categorias': [CATEGORIAS],
      'GET /productos/1/instrucciones': [[LAVAR]],
      'PUT /admin/productos/1': [{ ...BOTELLA, marca: 'Postobón' }],
      'PUT /admin/instrucciones/5': [{ ...LAVAR, descripcion: 'Enjuágala y sécala' }],
    })
    montar()
    await userEvent.click(await screen.findByRole('button', { name: 'Editar Botella plástica PET' }))
    const formulario = screen.getByRole('form', { name: 'Editar producto' })
    expect(within(formulario).getByLabelText('Código QR')).toBeDisabled()
    expect(screen.getByRole('img', { name: 'QR de QR-001' })).toBeInTheDocument()
    const marca = within(formulario).getByLabelText('Marca')
    await userEvent.clear(marca)
    await userEvent.type(marca, 'Postobón')
    await userEvent.click(within(formulario).getByRole('button', { name: 'Guardar producto' }))
    await waitFor(() => expect(de(llamadas, 'PUT /admin/productos/1')).toHaveLength(1))
    const cuerpo = de(llamadas, 'PUT /admin/productos/1')[0].cuerpo as Record<string, unknown>
    expect(cuerpo.marca).toBe('Postobón')
    expect(cuerpo).not.toHaveProperty('codigoQR')

    const instrucciones = screen.getByRole('region', { name: 'Instrucciones' })
    await userEvent.click(await within(instrucciones).findByRole('button', { name: 'Editar instrucción: Enjuágala antes de botarla' }))
    const texto = within(instrucciones).getByLabelText('Texto de la instrucción')
    await userEvent.clear(texto)
    await userEvent.type(texto, 'Enjuágala y sécala')
    await userEvent.click(within(instrucciones).getByRole('button', { name: 'Guardar instrucción' }))
    expect(await within(instrucciones).findByText('Enjuágala y sécala')).toBeInTheDocument()
    expect(de(llamadas, 'PUT /admin/instrucciones/5')[0].cuerpo).toEqual({ descripcion: 'Enjuágala y sécala', tipoDisposicion: 'PREPARACION' })
  })
})

async function llenarProducto(formulario: HTMLElement, datos: { codigo: string; nombre?: string; categoria?: string }) {
  const f = within(formulario)
  await userEvent.type(f.getByLabelText('Código QR'), datos.codigo)
  await userEvent.type(f.getByLabelText('Nombre'), datos.nombre ?? 'Botella')
  await userEvent.type(f.getByLabelText('Descripción'), 'Envase')
  await userEvent.type(f.getByLabelText('Marca'), 'Genérica')
  await userEvent.type(f.getByLabelText('Material principal'), 'Aluminio')
  await userEvent.selectOptions(f.getByLabelText('Categoría'), datos.categoria ?? 'Aprovechables')
}

describe('gestión de puntos de reciclaje', () => {
  async function abrirPuntos(respuestas: Record<string, Respuesta[]>) {
    const llamadas = simularAPI({ 'GET /admin/productos': [[]], 'GET /categorias': [CATEGORIAS, CATEGORIAS], ...respuestas })
    montar()
    await userEvent.click(screen.getByRole('button', { name: 'Puntos de reciclaje' }))
    return llamadas
  }

  it('lista los puntos y exige elegir la ubicación', async () => {
    const llamadas = await abrirPuntos({ 'GET /puntos-reciclaje': [[LAURELES]] })
    const lista = await screen.findByRole('list', { name: 'Puntos de reciclaje' })
    expect(within(lista).getByText('Punto Limpio Laureles')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Nuevo punto' }))
    const formulario = screen.getByRole('form', { name: 'Nuevo punto' })
    expect(within(formulario).getByText(/Toca el mapa/)).toBeInTheDocument()
    await userEvent.type(within(formulario).getByLabelText('Nombre'), 'Ecopunto Belén')
    await userEvent.type(within(formulario).getByLabelText('Dirección'), 'Cra 76 # 30-20')
    await userEvent.type(within(formulario).getByLabelText('Horarios de atención'), 'L-V 8-17')
    await userEvent.click(within(formulario).getByRole('button', { name: 'Guardar punto' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Elige la ubicación')
    expect(de(llamadas, 'POST /admin/puntos-reciclaje')).toHaveLength(0)
  })

  it('crea un punto con ubicación y categorías', async () => {
    const nuevo = { id: 7, nombre: 'Ecopunto Belén', direccion: 'Cra 76 # 30-20', latitud: 6.23, longitud: -75.6,
      horariosAtencion: 'L-V 8-17', categoriasAceptadas: [3] }
    const llamadas = await abrirPuntos({
      'GET /puntos-reciclaje': [[LAURELES], [LAURELES, nuevo]],
      'POST /admin/puntos-reciclaje': [{ estado: 201, cuerpo: nuevo }],
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo punto' }))
    const f = within(screen.getByRole('form', { name: 'Nuevo punto' }))
    await userEvent.type(f.getByLabelText('Nombre'), 'Ecopunto Belén')
    await userEvent.type(f.getByLabelText('Dirección'), 'Cra 76 # 30-20')
    await userEvent.type(f.getByLabelText('Horarios de atención'), 'L-V 8-17')
    await userEvent.type(f.getByLabelText('Latitud'), '6.23')
    await userEvent.type(f.getByLabelText('Longitud'), '-75.6')
    await userEvent.click(f.getByRole('checkbox', { name: 'Orgánicos aprovechables' }))
    await userEvent.click(f.getByRole('button', { name: 'Guardar punto' }))

    const lista = screen.getByRole('list', { name: 'Puntos de reciclaje' })
    expect(await within(lista).findByText('Ecopunto Belén')).toBeInTheDocument()
    expect(de(llamadas, 'POST /admin/puntos-reciclaje')[0].cuerpo).toEqual({ nombre: 'Ecopunto Belén', direccion: 'Cra 76 # 30-20',
      horariosAtencion: 'L-V 8-17', latitud: 6.23, longitud: -75.6, categoriasAceptadas: [3] })
  })

  it('edita un punto existente', async () => {
    const llamadas = await abrirPuntos({
      'GET /puntos-reciclaje': [[LAURELES], [{ ...LAURELES, horariosAtencion: 'L-D 7:00-19:00' }]],
      'PUT /admin/puntos-reciclaje/1': [{ ...LAURELES, horariosAtencion: 'L-D 7:00-19:00' }],
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Editar Punto Limpio Laureles' }))
    const f = within(screen.getByRole('form', { name: 'Editar punto' }))
    expect(f.getByLabelText('Latitud')).toHaveValue(6.2455)
    expect(f.getByRole('checkbox', { name: 'Aprovechables' })).toBeChecked()
    const horario = f.getByLabelText('Horarios de atención')
    await userEvent.clear(horario)
    await userEvent.type(horario, 'L-D 7:00-19:00')
    await userEvent.click(f.getByRole('button', { name: 'Guardar punto' }))
    await waitFor(() => expect(de(llamadas, 'PUT /admin/puntos-reciclaje/1')).toHaveLength(1))
    expect(de(llamadas, 'PUT /admin/puntos-reciclaje/1')[0].cuerpo).toMatchObject({ horariosAtencion: 'L-D 7:00-19:00', latitud: 6.2455 })
  })
})
