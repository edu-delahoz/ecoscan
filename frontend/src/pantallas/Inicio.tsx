import { Link } from 'react-router-dom'
import { useSesion } from '../sesion/contexto'

/** Pantalla provisional: S4b la reemplaza por el esqueleto con barra inferior. */
export function Inicio() {
  const { esAdministrador, salir } = useSesion()
  return (
    <main>
      <h1>Inicio</h1>
      <p>Bienvenida a EcoScan.</p>
      {esAdministrador && <p><Link to="/admin">Administración</Link></p>}
      <button type="button" onClick={salir}>Salir</button>
    </main>
  )
}
