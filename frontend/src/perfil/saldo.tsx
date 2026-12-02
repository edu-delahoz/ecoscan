import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useSesion } from '../sesion/contexto'

interface Saldo {
  /** Saldo de EcoPuntos; null mientras no se ha leído (o si la API falló). */
  saldo: number | null
  refrescar: () => void
}

const ContextoSaldo = createContext<Saldo | null>(null)

/** Lee el saldo de `/perfil/ecopuntos` al montar y cada vez que alguien llama `refrescar` (p. ej. tras un escaneo). */
export function ProveedorSaldo({ children }: { children: ReactNode }) {
  const { cliente } = useSesion()
  const [saldo, setSaldo] = useState<number | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let vigente = true
    cliente.ecoPuntos()
      .then((r) => { if (vigente) setSaldo(r.saldo) })
      // Un fallo de la cabecera no debe tumbar la pantalla: se queda el último saldo conocido.
      .catch(() => {})
    return () => { vigente = false }
  }, [cliente, version])

  const refrescar = useCallback(() => setVersion((v) => v + 1), [])
  const valor = useMemo(() => ({ saldo, refrescar }), [saldo, refrescar])
  return <ContextoSaldo.Provider value={valor}>{children}</ContextoSaldo.Provider>
}

const sinProveedor: Saldo = { saldo: null, refrescar: () => {} }

/** Fuera de `<ProveedorSaldo>` (pantallas públicas, pruebas aisladas) devuelve un saldo vacío que no hace nada. */
// eslint-disable-next-line react-refresh/only-export-components
export function useSaldo(): Saldo {
  return useContext(ContextoSaldo) ?? sinProveedor
}
