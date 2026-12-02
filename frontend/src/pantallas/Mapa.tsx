import { useEffect, useState } from 'react'
import type { PuntoReciclaje } from '../api/ClienteAPI'
import { DetallePunto } from '../mapa/DetallePunto'
import { GestorMapa } from '../mapa/GestorMapa'
import { formatoKm, obtenerUbicacion, type Ubicacion } from '../mapa/ubicacion'
import { useSesion } from '../sesion/contexto'

const RADIOS_KM = [1, 3, 5] as const

/** Pestaña Mapa: puntos de reciclaje de Medellín, los cercanos a la persona y el detalle del que toque. */
export function Mapa() {
  const { cliente } = useSesion()
  const [ubicacion, setUbicacion] = useState<Ubicacion | null>(null)
  const [todos, setTodos] = useState<PuntoReciclaje[]>([])
  const [radioKm, setRadioKm] = useState<number>(3)
  const [cercanos, setCercanos] = useState<PuntoReciclaje[] | null>(null)
  const [elegido, setElegido] = useState<PuntoReciclaje | null>(null)
  const [error, setError] = useState<string | null>(null)

  const informar = (e: unknown) => setError(e instanceof Error ? e.message : 'No se pudieron cargar los puntos de reciclaje.')

  useEffect(() => {
    obtenerUbicacion().then(setUbicacion)
    cliente.puntosReciclaje().then(setTodos, informar)
  }, [cliente])

  useEffect(() => {
    if (!ubicacion) return
    let vigente = true
    cliente.puntosCercanos(ubicacion.latitud, ubicacion.longitud, radioKm).then(
      (puntos) => vigente && setCercanos(puntos),
      (e) => vigente && informar(e),
    )
    return () => { vigente = false }
  }, [cliente, ubicacion, radioKm])

  // La distancia solo viene en la consulta de cercanos.
  const distanciaDe = (id: number) => cercanos?.find((p) => p.id === id)?.distanciaKm

  return (
    <main className="pantalla-mapa">
      <h1>Mapa</h1>
      {!ubicacion && <p className="texto-suave">Buscando tu ubicación…</p>}
      {ubicacion?.aproximada && <p className="texto-suave">No tenemos tu ubicación. Usamos el centro de Medellín.</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {ubicacion && <GestorMapa centro={ubicacion} puntos={todos} alElegir={setElegido} />}

      {elegido && <DetallePunto key={elegido.id} puntoId={elegido.id} distanciaKm={distanciaDe(elegido.id)} alCerrar={() => setElegido(null)} />}

      <section aria-label="Puntos cercanos" className="puntos">
        <div className="cabecera-cercanos">
          <h2>Cerca de ti</h2>
          <fieldset className="radios">
            <legend>Radio de búsqueda</legend>
            {RADIOS_KM.map((km) => (
              <label key={km}>
                <input type="radio" name="radio" value={km} checked={radioKm === km} onChange={() => setRadioKm(km)} />
                {km} km
              </label>
            ))}
          </fieldset>
        </div>
        {cercanos && cercanos.length === 0 && <p>No hay puntos de reciclaje a menos de {radioKm} km.</p>}
        {cercanos && cercanos.length > 0 && (
          <ul aria-label="Puntos de reciclaje cercanos" className="lista-puntos">
            {cercanos.map((punto) => (
              <li key={punto.id}>
                <button type="button" className="punto-cercano" onClick={() => setElegido(punto)}>
                  <strong>{punto.nombre}</strong>
                  <span>{punto.direccion}</span>
                  {punto.distanciaKm !== undefined && <span className="texto-suave">{formatoKm.format(punto.distanciaKm)} km</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
