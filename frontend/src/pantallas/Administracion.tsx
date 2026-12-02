import { Link } from 'react-router-dom'

/** Pantalla provisional del administrador; las herramientas llegan en S7. */
export function Administracion() {
  return (
    <main>
      <h1>Administración</h1>
      <p><Link to="/">Volver al inicio</Link></p>
    </main>
  )
}
