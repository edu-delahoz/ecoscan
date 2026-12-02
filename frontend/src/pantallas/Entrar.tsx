import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useSesion } from '../sesion/contexto'
import { FormularioSesion } from '../sesion/FormularioSesion'
import { RUTA_INICIO } from '../rutas'

export function Entrar() {
  const { token, entrar } = useSesion()
  const navegar = useNavigate()
  const destino = (useLocation().state as { desde?: string } | null)?.desde ?? RUTA_INICIO
  if (token) return <Navigate to={destino} replace />

  return (
    <FormularioSesion
      titulo="Entrar"
      textoBoton="Entrar"
      alEnviar={async (datos) => {
        await entrar({ correo: String(datos.get('correo')), clave: String(datos.get('clave')) })
        navegar(destino, { replace: true })
      }}
      pie={<p>¿No tienes cuenta? <Link to="/registro">Regístrate</Link></p>}
    >
      <label>Correo<input name="correo" type="email" autoComplete="email" required /></label>
      <label>Clave<input name="clave" type="password" autoComplete="current-password" required /></label>
    </FormularioSesion>
  )
}
