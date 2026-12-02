/**
 * Catálogo único de pantallas. La app arma el enrutador desde aquí y e2e/permisos.spec.ts lo recorre:
 * toda pantalla nueva se declara en esta lista y queda cubierta por las pruebas de permisos al nacer.
 */
export type IdRuta = 'entrar' | 'registro' | 'inicio' | 'administracion'

export interface Ruta {
  id: IdRuta
  ruta: string
  /** Texto del encabezado principal de la pantalla (las pruebas lo buscan). */
  titulo: string
  privada: boolean
  soloAdmin: boolean
}

export const rutas: readonly Ruta[] = [
  { id: 'entrar', ruta: '/entrar', titulo: 'Entrar', privada: false, soloAdmin: false },
  { id: 'registro', ruta: '/registro', titulo: 'Crear cuenta', privada: false, soloAdmin: false },
  { id: 'inicio', ruta: '/', titulo: 'Inicio', privada: true, soloAdmin: false },
  { id: 'administracion', ruta: '/admin', titulo: 'Administración', privada: true, soloAdmin: true },
]

export const RUTA_ENTRAR = '/entrar'
export const RUTA_INICIO = '/'
