import { useState } from 'react'
import { Productos } from '../admin/Productos'
import { Puntos } from '../admin/Puntos'

const SECCIONES = { productos: 'Productos', puntos: 'Puntos de reciclaje' } as const
type Seccion = keyof typeof SECCIONES

/** Pestaña Admin (solo administrador): catálogo de productos con sus instrucciones y puntos de reciclaje. */
export function Administracion() {
  const [seccion, setSeccion] = useState<Seccion>('productos')
  return (
    <main className="administracion">
      <h1>Administración</h1>
      <nav aria-label="Secciones de administración" className="selector-seccion">
        {(Object.keys(SECCIONES) as Seccion[]).map((s) => (
          <button key={s} type="button" aria-pressed={seccion === s} className={seccion === s ? '' : 'secundario'}
            onClick={() => setSeccion(s)}>{SECCIONES[s]}</button>
        ))}
      </nav>
      {seccion === 'productos' ? <Productos /> : <Puntos />}
    </main>
  )
}
