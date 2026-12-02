/**
 * Catálogo único de pantallas. La app arma el enrutador desde aquí y e2e/permisos.spec.ts lo recorre:
 * toda pantalla nueva se declara en esta lista y queda cubierta por las pruebas de permisos al nacer.
 */
export type IdRuta = 'entrar' | 'registro' | 'inicio' | 'mapa' | 'perfil' | 'administracion'

export interface Ruta {
  id: IdRuta
  ruta: string
  /** Texto del encabezado principal de la pantalla (las pruebas lo buscan). */
  titulo: string
  privada: boolean
  soloAdmin: boolean
  /** Etiqueta en la barra inferior; solo las rutas que la tienen aparecen ahí (en este orden; las soloAdmin, solo al administrador). */
  pestana?: string
}

export const rutas: readonly Ruta[] = [
  { id: 'entrar', ruta: '/entrar', titulo: 'Entrar', privada: false, soloAdmin: false },
  { id: 'registro', ruta: '/registro', titulo: 'Crear cuenta', privada: false, soloAdmin: false },
  { id: 'inicio', ruta: '/', titulo: 'Inicio', privada: true, soloAdmin: false, pestana: 'Escanear' },
  { id: 'mapa', ruta: '/mapa', titulo: 'Mapa', privada: true, soloAdmin: false, pestana: 'Mapa' },
  { id: 'perfil', ruta: '/perfil', titulo: 'Perfil', privada: true, soloAdmin: false, pestana: 'Perfil' },
  { id: 'administracion', ruta: '/admin', titulo: 'Administración', privada: true, soloAdmin: true, pestana: 'Admin' },
]

export const RUTA_ENTRAR = '/entrar'
export const RUTA_INICIO = '/'
