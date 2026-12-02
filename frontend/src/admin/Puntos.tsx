import { useCallback, useEffect, useState, type SyntheticEvent } from 'react'
import type { Categoria, PuntoReciclaje, PuntoReciclajeEntrada } from '../api/ClienteAPI'
import { GestorMapa } from '../mapa/GestorMapa'
import { CENTRO_MEDELLIN } from '../mapa/ubicacion'
import { useSesion } from '../sesion/contexto'
import { mensajeDe } from './comun'

type Modo = { tipo: 'cerrado' } | { tipo: 'nuevo' } | { tipo: 'editar'; punto: PuntoReciclaje }

/** Los campos del formulario son texto (latitud y longitud incluidas) hasta validar. */
interface Borrador { nombre: string; direccion: string; horariosAtencion: string; latitud: string; longitud: string; categoriasAceptadas: number[] }

const borradorDe = (p: PuntoReciclaje | null): Borrador => p
  ? { ...p, latitud: String(p.latitud), longitud: String(p.longitud) }
  : { nombre: '', direccion: '', horariosAtencion: '', latitud: '', longitud: '', categoriasAceptadas: [] }

const redondear = (n: number) => String(Math.round(n * 1e6) / 1e6)

function FormularioPunto({ inicial, categorias, alGuardar }: {
  inicial: PuntoReciclaje | null
  categorias: Categoria[]
  alGuardar: (datos: PuntoReciclajeEntrada) => Promise<void>
}) {
  const [datos, setDatos] = useState<Borrador>(() => borradorDe(inicial))
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  const latitud = Number(datos.latitud)
  const longitud = Number(datos.longitud)
  const hayUbicacion = datos.latitud.trim() !== '' && datos.longitud.trim() !== '' && Number.isFinite(latitud) && Number.isFinite(longitud)
    && Math.abs(latitud) <= 90 && Math.abs(longitud) <= 180

  function alternarCategoria(id: number) {
    const { categoriasAceptadas: actuales } = datos
    setDatos({ ...datos, categoriasAceptadas: actuales.includes(id) ? actuales.filter((c) => c !== id) : [...actuales, id] })
  }

  async function enviar(evento: SyntheticEvent) {
    evento.preventDefault()
    const nombre = datos.nombre.trim(), direccion = datos.direccion.trim(), horariosAtencion = datos.horariosAtencion.trim()
    if (!nombre || !direccion || !horariosAtencion) return setError('Completa el nombre, la dirección y el horario.')
    if (!hayUbicacion) return setError('Elige la ubicación tocando el mapa (o escribe latitud y longitud).')
    setError(null)
    setGuardando(true)
    try {
      await alGuardar({ nombre, direccion, horariosAtencion, latitud, longitud, categoriasAceptadas: datos.categoriasAceptadas })
    } catch (e) {
      setError(mensajeDe(e, 'No se pudo guardar el punto.'))
    } finally {
      setGuardando(false)
    }
  }

  // Vista previa del punto en el mapa mientras se elige su ubicación.
  const previa: PuntoReciclaje[] = hayUbicacion
    ? [{ id: inicial?.id ?? 0, nombre: datos.nombre || 'Punto nuevo', direccion: datos.direccion, horariosAtencion: datos.horariosAtencion,
        latitud, longitud, categoriasAceptadas: datos.categoriasAceptadas }]
    : []

  return (
    <form aria-label={inicial ? 'Editar punto' : 'Nuevo punto'} onSubmit={enviar} noValidate>
      <label>Nombre<input value={datos.nombre} maxLength={200} onChange={(e) => setDatos({ ...datos, nombre: e.target.value })} /></label>
      <label>Dirección<input value={datos.direccion} maxLength={200} onChange={(e) => setDatos({ ...datos, direccion: e.target.value })} /></label>
      <label>Horarios de atención
        <input value={datos.horariosAtencion} maxLength={200} onChange={(e) => setDatos({ ...datos, horariosAtencion: e.target.value })} />
      </label>
      <fieldset className="categorias-punto">
        <legend>Categorías que recibe</legend>
        {categorias.map((c) => (
          <label key={c.id} className="casilla">
            <input type="checkbox" checked={datos.categoriasAceptadas.includes(c.id)} onChange={() => alternarCategoria(c.id)} />{c.nombre}
          </label>
        ))}
      </fieldset>
      <p className="texto-suave">Toca el mapa para elegir la ubicación.</p>
      <GestorMapa centro={hayUbicacion ? { latitud, longitud, aproximada: true } : { ...CENTRO_MEDELLIN, aproximada: true }}
        puntos={previa} alElegir={() => {}}
        alTocarMapa={(c) => setDatos((d) => ({ ...d, latitud: redondear(c.latitud), longitud: redondear(c.longitud) }))} />
      <div className="coordenadas">
        <label>Latitud<input type="number" step="any" inputMode="decimal" value={datos.latitud}
          onChange={(e) => setDatos({ ...datos, latitud: e.target.value })} /></label>
        <label>Longitud<input type="number" step="any" inputMode="decimal" value={datos.longitud}
          onChange={(e) => setDatos({ ...datos, longitud: e.target.value })} /></label>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      <button type="submit" disabled={guardando}>Guardar punto</button>
    </form>
  )
}

/** Puntos de reciclaje: lista, crear y editar eligiendo la ubicación en el mapa. */
export function Puntos() {
  const { cliente } = useSesion()
  const [puntos, setPuntos] = useState<PuntoReciclaje[]>([])
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [modo, setModo] = useState<Modo>({ tipo: 'cerrado' })
  const [aviso, setAviso] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(() => cliente.puntosReciclaje().then(
    setPuntos, (e) => setError(mensajeDe(e, 'No se pudieron cargar los puntos de reciclaje.'))), [cliente])

  useEffect(() => {
    cargar()
    cliente.categorias().then(setCategorias, (e) => setError(mensajeDe(e, 'No se pudieron cargar las categorías.')))
  }, [cliente, cargar])

  async function guardar(datos: PuntoReciclajeEntrada) {
    if (modo.tipo === 'editar') await cliente.actualizarPunto(modo.punto.id, datos)
    else await cliente.registrarPunto(datos)
    setModo({ tipo: 'cerrado' })
    setAviso(`Punto «${datos.nombre}» guardado.`)
    await cargar()
  }

  const abrir = (siguiente: Modo) => { setAviso(null); setModo(siguiente) }

  return (
    <div className="seccion-admin">
      <button type="button" onClick={() => abrir({ tipo: 'nuevo' })}>Nuevo punto</button>
      {aviso && <p role="status">{aviso}</p>}
      {error && <p className="error">{error}</p>}

      {modo.tipo !== 'cerrado' && (
        <div className="panel-admin">
          <FormularioPunto key={modo.tipo === 'editar' ? modo.punto.id : 'nuevo'} categorias={categorias}
            inicial={modo.tipo === 'editar' ? modo.punto : null} alGuardar={guardar} />
          <button type="button" className="secundario" onClick={() => abrir({ tipo: 'cerrado' })}>Cerrar</button>
        </div>
      )}

      <ul aria-label="Puntos de reciclaje" className="lista-admin">
        {puntos.map((p) => (
          <li key={p.id}>
            <div><strong>{p.nombre}</strong><span className="texto-suave">{p.direccion} · {p.horariosAtencion}</span></div>
            <button type="button" className="secundario" aria-label={`Editar ${p.nombre}`}
              onClick={() => abrir({ tipo: 'editar', punto: p })}>Editar</button>
          </li>
        ))}
      </ul>
    </div>
  )
}
