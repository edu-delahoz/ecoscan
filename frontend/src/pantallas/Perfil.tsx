import { Link } from 'react-router-dom'
import { useSesion } from '../sesion/contexto'

/** Pestaña Perfil: S7 añade los datos del usuario, el historial y el progreso. */
export function Perfil() {
  const { esAdministrador, salir } = useSesion()
  return (
    <main>
      <h1>Perfil</h1>
      {esAdministrador && <p><Link to="/admin">Administración</Link></p>}
      <button type="button" className="secundario" onClick={salir}>Salir</button>
    </main>
  )
}
