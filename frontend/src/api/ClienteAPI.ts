/** Cliente único de la API de EcoScan: token Bearer, errores tipados y tabla de endpoints (la lee la prueba de contrato). */

// --- Tipos (espejo de backend/ecoscan/api/esquemas.py y de las respuestas de rutas.py) ---
export type Rol = 'USUARIO' | 'ADMINISTRADOR'
export type TipoInstruccion = 'DISPOSICION' | 'PREPARACION'

export interface RegistroEntrada { nombre: string; correo: string; clave: string }
export interface SesionEntrada { correo: string; clave: string }
export interface SesionSalida { token: string; tipo: string; rol: Rol }
export interface UsuarioSalida { id: number; nombre: string; correo: string; rol: Rol }
export interface EscaneoEntrada { codigoLeido: string; idOperacion: string }
export interface ProductoEntrada {
  nombre: string; descripcion: string; marca: string; materialPrincipal: string; categoriaId: number; codigoQR: string
}
export type ProductoActualizacion = Partial<Omit<ProductoEntrada, 'codigoQR'>>
export interface ProductoSalida extends ProductoEntrada { id: number }
export interface InstruccionEntrada { descripcion: string; tipoDisposicion: TipoInstruccion }
export interface InstruccionSalida extends InstruccionEntrada { id: number; productoId: number }
export interface PuntoReciclajeEntrada {
  nombre: string; direccion: string; latitud: number; longitud: number; horariosAtencion: string; categoriasAceptadas: number[]
}
export interface PuntoReciclaje extends PuntoReciclajeEntrada { id: number; distanciaKm?: number }
export type PuntoReciclajeActualizacion = Partial<PuntoReciclajeEntrada>
export type CondicionMaterial = 'RECICLABLE' | 'REUTILIZABLE' | 'COMPOSTABLE' | 'NO_APROVECHABLE'
export type ColorCaneca = 'Blanca' | 'Verde' | 'Negra'
export interface Categoria { id: number; nombre: string; descripcion: string; colorCaneca: ColorCaneca; condicion: CondicionMaterial }
/** Ficha que arma el backend (dominio/ficha_residuo.py). */
export interface FichaResiduo {
  productoId: number; codigoQR: string; nombreProducto: string; descripcion: string; marca: string; materialPrincipal: string
  categoriaId: number; tipoResiduo: string; condicionMaterial: CondicionMaterial; colorCaneca: ColorCaneca
  /** Instrucciones de disposición. */
  instrucciones: string[]
  /** Instrucciones de preparación (antes de desechar). */
  recomendaciones: string[]
  recomendacionGeneral: string
}
export type EstadoEscaneo = 'IDENTIFICADO' | 'NO_REGISTRADO' | 'BUSCANDO'
export interface ResultadoEscaneo { estado: EstadoEscaneo; mensaje: string; ficha: FichaResiduo | null; puntosOtorgados: number }
export interface Perfil { id: number; nombre: string; correo: string; rol: Rol; fechaRegistro: string; ecoPuntos: number }
export interface MovimientoPuntos { cantidad: number; motivo: string; productoId: number | null; fechaHora: string }
export interface EcoPuntos { saldo: number; movimientos: MovimientoPuntos[] }
export interface Progreso {
  totalEscaneos: number; productosDistintos: number
  /** Escaneos de productos registrados por nombre de categoría. */
  escaneosPorCategoria: Record<string, number>
  tieneProgreso: boolean; mensaje: string | null
}
export interface ConsultaHistorial { codigoLeido: string; productoId: number | null; fechaHora: string }

// --- Tabla de endpoints (S4–S8) ---
type Metodo = 'GET' | 'POST' | 'PUT'
export const PREFIJO_API = '/api/v1'

export const endpoints = {
  registrar: { metodo: 'POST', ruta: '/auth/registro' },
  iniciarSesion: { metodo: 'POST', ruta: '/auth/sesion' },
  escanear: { metodo: 'POST', ruta: '/escaneos' },
  productoPorCodigo: { metodo: 'GET', ruta: '/productos/codigo/{codigoQR}' },
  productoPorId: { metodo: 'GET', ruta: '/productos/{productoId}' },
  instruccionesDeProducto: { metodo: 'GET', ruta: '/productos/{productoId}/instrucciones' },
  puntosParaProducto: { metodo: 'GET', ruta: '/productos/{productoId}/puntos-reciclaje' },
  categorias: { metodo: 'GET', ruta: '/categorias' },
  puntosReciclaje: { metodo: 'GET', ruta: '/puntos-reciclaje' },
  puntosCercanos: { metodo: 'GET', ruta: '/puntos-reciclaje/cercanos' },
  puntoReciclaje: { metodo: 'GET', ruta: '/puntos-reciclaje/{puntoId}' },
  perfil: { metodo: 'GET', ruta: '/perfil' },
  ecoPuntos: { metodo: 'GET', ruta: '/perfil/ecopuntos' },
  progreso: { metodo: 'GET', ruta: '/perfil/progreso' },
  historial: { metodo: 'GET', ruta: '/perfil/historial' },
  listarProductos: { metodo: 'GET', ruta: '/admin/productos' },
  registrarProducto: { metodo: 'POST', ruta: '/admin/productos' },
  actualizarProducto: { metodo: 'PUT', ruta: '/admin/productos/{productoId}' },
  registrarInstruccion: { metodo: 'POST', ruta: '/admin/productos/{productoId}/instrucciones' },
  actualizarInstruccion: { metodo: 'PUT', ruta: '/admin/instrucciones/{instruccionId}' },
  registrarPunto: { metodo: 'POST', ruta: '/admin/puntos-reciclaje' },
  actualizarPunto: { metodo: 'PUT', ruta: '/admin/puntos-reciclaje/{puntoId}' },
} as const satisfies Record<string, { metodo: Metodo; ruta: string }>

type NombreEndpoint = keyof typeof endpoints
type Parametros = Record<string, string | number>

/** Error de la API con el estado HTTP y el mensaje que devolvió el backend (`{"detalle": ...}`). */
export class ErrorAPI extends Error {
  readonly estado: number
  constructor(estado: number, mensaje: string) {
    super(mensaje)
    this.name = 'ErrorAPI'
    this.estado = estado
  }
}

export const URL_API_POR_DEFECTO = 'http://localhost:8000'

async function mensajeDeError(respuesta: Response): Promise<string> {
  try {
    const cuerpo = await respuesta.json()
    if (typeof cuerpo?.detalle === 'string') return cuerpo.detalle
    // Errores de validación de FastAPI: {"detail": [{"msg": ...}]}
    if (Array.isArray(cuerpo?.detail)) return cuerpo.detail.map((d: { msg: string }) => d.msg).join('. ')
    if (typeof cuerpo?.detail === 'string') return cuerpo.detail
  } catch {
    // cuerpo vacío o no JSON
  }
  return `Error ${respuesta.status} al hablar con el servidor`
}

export class ClienteAPI {
  private readonly urlBase: string
  private readonly obtenerToken: () => string | null

  constructor(urlBase: string = import.meta.env.VITE_URL_API || URL_API_POR_DEFECTO, obtenerToken: () => string | null = () => null) {
    this.urlBase = urlBase.replace(/\/+$/, '')
    this.obtenerToken = obtenerToken
  }

  private async llamar<T>(nombre: NombreEndpoint, opciones: { ruta?: Parametros; consulta?: Parametros; cuerpo?: unknown } = {}): Promise<T> {
    const { metodo, ruta } = endpoints[nombre]
    const camino = ruta.replace(/\{(\w+)\}/g, (_, clave: string) => {
      const valor = opciones.ruta?.[clave]
      if (valor === undefined) throw new Error(`Falta el parámetro «${clave}» para ${nombre}`)
      return encodeURIComponent(String(valor))
    })
    const url = new URL(`${this.urlBase}${PREFIJO_API}${camino}`)
    for (const [clave, valor] of Object.entries(opciones.consulta ?? {})) url.searchParams.set(clave, String(valor))

    const cabeceras: Record<string, string> = { Accept: 'application/json' }
    const token = this.obtenerToken()
    if (token) cabeceras.Authorization = `Bearer ${token}`
    if (opciones.cuerpo !== undefined) cabeceras['Content-Type'] = 'application/json'

    let respuesta: Response
    try {
      respuesta = await fetch(url, {
        method: metodo,
        headers: cabeceras,
        body: opciones.cuerpo === undefined ? undefined : JSON.stringify(opciones.cuerpo),
      })
    } catch {
      throw new ErrorAPI(0, 'No se pudo conectar con el servidor. Revisa tu conexión.')
    }
    if (!respuesta.ok) throw new ErrorAPI(respuesta.status, await mensajeDeError(respuesta))
    if (respuesta.status === 204) return undefined as T
    return (await respuesta.json()) as T
  }

  // Autenticación
  registrar = (datos: RegistroEntrada) => this.llamar<UsuarioSalida>('registrar', { cuerpo: datos })
  iniciarSesion = (datos: SesionEntrada) => this.llamar<SesionSalida>('iniciarSesion', { cuerpo: datos })

  // Productos y escaneo
  escanear = (datos: EscaneoEntrada) => this.llamar<ResultadoEscaneo>('escanear', { cuerpo: datos })
  productoPorCodigo = (codigoQR: string) => this.llamar<FichaResiduo>('productoPorCodigo', { ruta: { codigoQR } })
  productoPorId = (productoId: number) => this.llamar<FichaResiduo>('productoPorId', { ruta: { productoId } })
  instruccionesDeProducto = (productoId: number) =>
    this.llamar<InstruccionSalida[]>('instruccionesDeProducto', { ruta: { productoId } })
  puntosParaProducto = (productoId: number, latitud: number, longitud: number, radioKm?: number) =>
    this.llamar<PuntoReciclaje[]>('puntosParaProducto', {
      ruta: { productoId }, consulta: { latitud, longitud, ...(radioKm ? { radioKm } : {}) },
    })
  categorias = () => this.llamar<Categoria[]>('categorias')

  // Puntos de reciclaje
  puntosReciclaje = () => this.llamar<PuntoReciclaje[]>('puntosReciclaje')
  puntosCercanos = (latitud: number, longitud: number, radioKm?: number) =>
    this.llamar<PuntoReciclaje[]>('puntosCercanos', { consulta: { latitud, longitud, ...(radioKm ? { radioKm } : {}) } })
  puntoReciclaje = (puntoId: number) => this.llamar<PuntoReciclaje>('puntoReciclaje', { ruta: { puntoId } })

  // Perfil y EcoPuntos
  perfil = () => this.llamar<Perfil>('perfil')
  ecoPuntos = () => this.llamar<EcoPuntos>('ecoPuntos')
  progreso = () => this.llamar<Progreso>('progreso')
  historial = () => this.llamar<ConsultaHistorial[]>('historial')

  // Administración
  listarProductos = (busqueda?: string) =>
    this.llamar<ProductoSalida[]>('listarProductos', { consulta: busqueda ? { busqueda } : {} })
  registrarProducto = (datos: ProductoEntrada) => this.llamar<ProductoSalida>('registrarProducto', { cuerpo: datos })
  actualizarProducto = (productoId: number, datos: ProductoActualizacion) =>
    this.llamar<ProductoSalida>('actualizarProducto', { ruta: { productoId }, cuerpo: datos })
  registrarInstruccion = (productoId: number, datos: InstruccionEntrada) =>
    this.llamar<InstruccionSalida>('registrarInstruccion', { ruta: { productoId }, cuerpo: datos })
  actualizarInstruccion = (instruccionId: number, datos: Partial<InstruccionEntrada>) =>
    this.llamar<InstruccionSalida>('actualizarInstruccion', { ruta: { instruccionId }, cuerpo: datos })
  registrarPunto = (datos: PuntoReciclajeEntrada) => this.llamar<PuntoReciclaje>('registrarPunto', { cuerpo: datos })
  actualizarPunto = (puntoId: number, datos: PuntoReciclajeActualizacion) =>
    this.llamar<PuntoReciclaje>('actualizarPunto', { ruta: { puntoId }, cuerpo: datos })
}
