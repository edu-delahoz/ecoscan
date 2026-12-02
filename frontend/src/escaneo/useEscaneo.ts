import { useCallback, useState } from 'react'
import { ErrorAPI, type EscaneoEntrada, type FichaResiduo } from '../api/ClienteAPI'
import { useSaldo } from '../perfil/saldo'
import { useSesion } from '../sesion/contexto'

export type EstadoEscaneo =
  | { tipo: 'listo' }
  | { tipo: 'enviando' }
  | { tipo: 'ficha'; ficha: FichaResiduo; puntosOtorgados: number }
  | { tipo: 'noRegistrado'; mensaje: string }
  | { tipo: 'sinRed'; mensaje: string }
  | { tipo: 'error'; mensaje: string }

/**
 * Envía un escaneo a la API. Cada código nuevo lleva su propio `idOperacion`;
 * «Reintentar» reenvía el mismo cuerpo para que el backend no duplique EcoPuntos.
 */
export function useEscaneo() {
  const { cliente } = useSesion()
  const { refrescar: refrescarSaldo } = useSaldo()
  const [estado, setEstado] = useState<EstadoEscaneo>({ tipo: 'listo' })
  const [ultimo, setUltimo] = useState<EscaneoEntrada | null>(null)

  const enviar = useCallback(async (cuerpo: EscaneoEntrada) => {
    setUltimo(cuerpo)
    setEstado({ tipo: 'enviando' })
    try {
      const resultado = await cliente.escanear(cuerpo)
      if (resultado.estado === 'IDENTIFICADO' && resultado.ficha) {
        setEstado({ tipo: 'ficha', ficha: resultado.ficha, puntosOtorgados: resultado.puntosOtorgados })
        if (resultado.puntosOtorgados > 0) refrescarSaldo()
      } else if (resultado.estado === 'NO_REGISTRADO') {
        setEstado({ tipo: 'noRegistrado', mensaje: resultado.mensaje })
      } else {
        setEstado({ tipo: 'listo' })
      }
    } catch (error) {
      if (error instanceof ErrorAPI && error.estado === 0) setEstado({ tipo: 'sinRed', mensaje: error.message })
      else setEstado({ tipo: 'error', mensaje: error instanceof Error ? error.message : 'No se pudo registrar el escaneo.' })
    }
  }, [cliente, refrescarSaldo])

  const escanear = useCallback((codigo: string) => {
    const codigoLeido = codigo.trim()
    if (!codigoLeido) return
    void enviar({ codigoLeido, idOperacion: crypto.randomUUID() })
  }, [enviar])

  const reintentar = useCallback(() => {
    if (ultimo) void enviar(ultimo)
  }, [enviar, ultimo])

  const reiniciar = useCallback(() => setEstado({ tipo: 'listo' }), [])

  return { estado, escanear, reintentar, reiniciar }
}
