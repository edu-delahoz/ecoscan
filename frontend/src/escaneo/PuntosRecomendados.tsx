import { useState } from 'react'
import type { PuntoReciclaje } from '../api/ClienteAPI'
import { useSesion } from '../sesion/contexto'

/** Centro de Medellín: se usa cuando no hay permiso de ubicación. */
const CENTRO_MEDELLIN = { latitud: 6.2442, longitud: -75.5812 }

type Ubicacion = { latitud: number; longitud: number; aproximada: boolean }

function obtenerUbicacion(): Promise<Ubicacion> {
  const respaldo = { ...CENTRO_MEDELLIN, aproximada: true }
  return new Promise((resolver) => {
    if (!navigator.geolocation) return resolver(respaldo)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolver({ latitud: coords.latitude, longitud: coords.longitude, aproximada: false }),
      () => resolver(respaldo),
      { timeout: 10000, maximumAge: 60000 },
    )
  })
}

const formatoKm = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 })

/** Puntos de reciclaje cercanos que aceptan la categoría del producto escaneado. */
export function PuntosRecomendados({ productoId }: { productoId: number }) {
  const { cliente } = useSesion()
  const [cargando, setCargando] = useState(false)
  const [aproximada, setAproximada] = useState(false)
  const [puntos, setPuntos] = useState<PuntoReciclaje[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function buscar() {
    setCargando(true)
    setError(null)
    const ubicacion = await obtenerUbicacion()
    setAproximada(ubicacion.aproximada)
    try {
      setPuntos(await cliente.puntosParaProducto(productoId, ubicacion.latitud, ubicacion.longitud))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar los puntos de reciclaje.')
    } finally {
      setCargando(false)
    }
  }

  return (
    <section aria-label="Puntos de reciclaje" className="puntos">
      {puntos === null && (
        <button type="button" className="secundario" onClick={buscar} disabled={cargando}>
          {cargando ? 'Buscando puntos…' : 'Ver puntos de reciclaje cercanos'}
        </button>
      )}
      {aproximada && <p className="texto-suave">No tenemos tu ubicación. Usamos el centro de Medellín.</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {puntos && puntos.length === 0 && <p>No hay puntos de reciclaje cercanos para este producto.</p>}
      {puntos && puntos.length > 0 && (
        <ul aria-label="Puntos de reciclaje cercanos" className="lista-puntos">
          {puntos.map((punto) => (
            <li key={punto.id}>
              <strong>{punto.nombre}</strong>
              <span>{punto.direccion}</span>
              {punto.distanciaKm !== undefined && <span className="texto-suave">{formatoKm.format(punto.distanciaKm)} km</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
