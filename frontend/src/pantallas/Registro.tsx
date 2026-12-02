import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useSesion } from '../sesion/contexto'
import { FormularioSesion } from '../sesion/FormularioSesion'
import { RUTA_INICIO } from '../rutas'

export function Registro() {
  const { token, registrarse } = useSesion()
  const navegar = useNavigate()
  if (token) return <Navigate to={RUTA_INICIO} replace />

  return (
    <FormularioSesion
      titulo="Crear cuenta"
      textoBoton="Crear cuenta"
      alEnviar={async (datos) => {
        await registrarse({
          nombre: String(datos.get('nombre')),
          correo: String(datos.get('correo')),
          clave: String(datos.get('clave')),
        })
        navegar(RUTA_INICIO, { replace: true })
      }}
      traducirError={(error) => (error.estado === 409 ? 'Correo ya registrado. ¿Quieres entrar?' : undefined)}
      pie={<p>¿Ya tienes cuenta? <Link to="/entrar">Entra</Link></p>}
    >
      <label>Nombre<input name="nombre" autoComplete="name" required minLength={2} maxLength={100} /></label>
      <label>Correo<input name="correo" type="email" autoComplete="email" required /></label>
      <label>Clave<input name="clave" type="password" autoComplete="new-password" required minLength={8} maxLength={128} /></label>
    </FormularioSesion>
  )
}
