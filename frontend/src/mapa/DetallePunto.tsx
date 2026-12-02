import { useEffect, useState } from 'react'
import type { PuntoReciclaje } from '../api/ClienteAPI'
import { useSesion } from '../sesion/contexto'
import { CATEGORIAS } from './categorias'
import { formatoKm } from './ubicacion'

interface Props { puntoId: number; distanciaKm?: number; alCerrar: () => void }

/** Detalle de un punto de reciclaje: dirección, horario, categorías aceptadas y enlace para llegar. */
export function DetallePunto({ puntoId, distanciaKm, alCerrar }: Props) {
  const { cliente } = useSesion()
  const [punto, setPunto] = useState<PuntoReciclaje | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let vigente = true
    cliente.puntoReciclaje(puntoId).then(
      (p) => vigente && setPunto(p),
      (e) => vigente && setError(e instanceof Error ? e.message : 'No se pudo cargar el punto de reciclaje.'),
    )
    return () => { vigente = false }
  }, [cliente, puntoId])

  if (error) return <p role="alert" className="error">{error}</p>
  if (!punto) return <p className="texto-suave">Cargando el punto…</p>

  const destino = `${punto.latitud},${punto.longitud}`
  return (
    <article aria-labelledby="titulo-punto" className="ficha detalle-punto">
      <div className="encabezado-detalle">
        <h2 id="titulo-punto">{punto.nombre}</h2>
        <button type="button" className="secundario cerrar" onClick={alCerrar}>Cerrar</button>
      </div>
      <dl className="datos-ficha">
        <div><dt>Dirección</dt><dd>{punto.direccion}</dd></div>
        <div><dt>Horario</dt><dd>{punto.horariosAtencion}</dd></div>
        {distanciaKm !== undefined && <div><dt>Distancia</dt><dd>{formatoKm.format(distanciaKm)} km</dd></div>}
      </dl>
      <section aria-label="Qué recibe">
        <h3>Qué recibe</h3>
        <ul>
          {punto.categoriasAceptadas.map((id) => <li key={id}>{CATEGORIAS[id]?.nombre ?? `Categoría ${id}`}</li>)}
        </ul>
      </section>
      <a className="boton-enlace" href={`https://www.google.com/maps/dir/?api=1&destination=${destino}`} target="_blank" rel="noreferrer">
        Cómo llegar
      </a>
    </article>
  )
}
