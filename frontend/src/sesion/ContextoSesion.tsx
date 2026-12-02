import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { ClienteAPI, type RegistroEntrada, type SesionEntrada } from '../api/ClienteAPI'
import { borrarToken, guardarToken, leerDatosToken, leerToken } from './almacen'
import { ContextoSesion, type Sesion } from './contexto'

function tokenVigente(): string | null {
  const token = leerToken()
  if (token && !leerDatosToken(token)) {
    borrarToken()
    return null
  }
  return token
}

export function ProveedorSesion({ children, urlAPI }: { children: ReactNode; urlAPI?: string }) {
  const [token, setToken] = useState<string | null>(tokenVigente)
  // El cliente lee el token del almacén en cada llamada: siempre usa el de la sesión vigente.
  const [cliente] = useState(() => new ClienteAPI(urlAPI, leerToken))

  const abrir = useCallback((nuevo: string) => {
    guardarToken(nuevo)
    setToken(nuevo)
  }, [])

  const entrar = useCallback(async (datos: SesionEntrada) => {
    abrir((await cliente.iniciarSesion(datos)).token)
  }, [cliente, abrir])

  const registrarse = useCallback(async (datos: RegistroEntrada) => {
    await cliente.registrar(datos)
    abrir((await cliente.iniciarSesion({ correo: datos.correo, clave: datos.clave })).token)
  }, [cliente, abrir])

  const salir = useCallback(() => {
    borrarToken()
    setToken(null)
  }, [])

  const sesion = useMemo<Sesion>(() => {
    const rol = leerDatosToken(token)?.rol ?? null
    return { cliente, token, rol, esAdministrador: rol === 'ADMINISTRADOR', entrar, registrarse, salir }
  }, [cliente, token, entrar, registrarse, salir])

  return <ContextoSesion.Provider value={sesion}>{children}</ContextoSesion.Provider>
}
