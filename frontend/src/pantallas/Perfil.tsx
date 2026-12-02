import { Link } from 'react-router-dom'
import { DatosPerfil } from '../perfil/Perfil'
import { useSesion } from '../sesion/contexto'

/** Pestaña Perfil: datos del usuario, EcoPuntos, progreso e historial; enlace a Administración y «Salir». */
export function Perfil() {
  const { esAdministrador, salir } = useSesion()
  return (
    <main>
      <h1>Perfil</h1>
      <DatosPerfil />
      {esAdministrador && <p><Link to="/admin">Administración</Link></p>}
      <button type="button" className="secundario" onClick={salir}>Salir</button>
    </main>
  )
}
