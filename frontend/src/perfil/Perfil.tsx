import { useEffect, useState } from 'react'
import type { ConsultaHistorial, EcoPuntos, Perfil, Progreso } from '../api/ClienteAPI'
import { useSesion } from '../sesion/contexto'
import { ProgresoCategorias } from './ProgresoCategorias'

interface Datos { perfil: Perfil; ecoPuntos: EcoPuntos; progreso: Progreso; historial: ConsultaHistorial[] }

const formatoFecha = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

/** «2 dic 2026 · 09:30» */
function fecha(iso: string): string {
  const partes = Object.fromEntries(formatoFecha.formatToParts(new Date(iso)).map((p) => [p.type, p.value]))
  return `${partes.day} ${partes.month.replace('.', '')} ${partes.year} · ${partes.hour}:${partes.minute}`
}

const plural = (n: number, singular: string, plural: string) => `${n} ${n === 1 ? singular : plural}`

/** Puntos que dio cada escaneo: el backend fecha la consulta y el movimiento con la misma hora. */
function puntosDe(consulta: ConsultaHistorial, ecoPuntos: EcoPuntos): number {
  return ecoPuntos.movimientos
    .filter((m) => m.productoId !== null && m.productoId === consulta.productoId && m.fechaHora === consulta.fechaHora)
    .reduce((suma, m) => suma + m.cantidad, 0)
}

/** Datos del usuario, saldo de EcoPuntos, progreso por categoría e historial de escaneos (HU 4.1.1, 4.2.1). */
export function DatosPerfil() {
  const { cliente } = useSesion()
  const [datos, setDatos] = useState<Datos | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let vigente = true
    Promise.all([cliente.perfil(), cliente.ecoPuntos(), cliente.progreso(), cliente.historial()])
      .then(([perfil, ecoPuntos, progreso, historial]) => { if (vigente) setDatos({ perfil, ecoPuntos, progreso, historial }) })
      .catch((e: unknown) => { if (vigente) setError(e instanceof Error ? e.message : 'No se pudo cargar tu perfil.') })
    return () => { vigente = false }
  }, [cliente, intento])

  const reintentar = () => {
    setError(null)
    setIntento((n) => n + 1)
  }

  if (error) {
    return (
      <div className="aviso-error">
        <p role="alert" className="error">{error}</p>
        <button type="button" className="secundario" onClick={reintentar}>Reintentar</button>
      </div>
    )
  }
  if (!datos) return <p aria-busy="true">Cargando tu perfil…</p>

  const { perfil, ecoPuntos, progreso, historial } = datos
  return (
    <>
      <section className="tarjeta datos-usuario" aria-label="Mis datos">
        <p className="nombre">{perfil.nombre}</p>
        <p className="correo">{perfil.correo}</p>
      </section>

      <section className="tarjeta" aria-labelledby="titulo-ecopuntos">
        <h2 id="titulo-ecopuntos">Mis EcoPuntos</h2>
        <p className="saldo-grande">{ecoPuntos.saldo}</p>
        <p className="texto-suave">{plural(historial.length, 'escaneo', 'escaneos')}</p>
      </section>

      <ProgresoCategorias progreso={progreso} />

      <section className="tarjeta" aria-labelledby="titulo-historial">
        <h2 id="titulo-historial">Historial</h2>
        {historial.length === 0 ? (
          <p className="texto-suave">Aún no has escaneado productos.</p>
        ) : (
          <ul className="historial" aria-label="Historial de escaneos">
            {historial.map((consulta, i) => {
              const puntos = puntosDe(consulta, ecoPuntos)
              return (
                <li key={`${consulta.fechaHora}-${i}`}>
                  <span className="codigo">{consulta.codigoLeido}</span>
                  <time dateTime={consulta.fechaHora}>{fecha(consulta.fechaHora)}</time>
                  <span className={puntos > 0 ? 'puntos' : 'puntos sin-puntos'}>{puntos > 0 ? `+${puntos}` : 'Sin puntos'}</span>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </>
  )
}
