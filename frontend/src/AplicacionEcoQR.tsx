import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { ProveedorSaldo, useSaldo } from './perfil/saldo'
import { rutas } from './rutas'
import { useSesion } from './sesion/contexto'

const pestanas = rutas.filter((r) => r.pestana)

// Trazos de 24×24 para cada pestaña; una pestaña sin icono muestra solo su etiqueta.
const iconos: Record<string, ReactNode> = {
  inicio: <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16" />,
  mapa: <path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />,
  perfil: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0" />,
  administracion: <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.5 7.5 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7.5 7.5 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.5 7.5 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7.5 7.5 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z" />,
}

/** Esqueleto de las pantallas privadas: cabecera con EcoPuntos, contenido y barra inferior de pestañas. */
export function AplicacionEcoQR() {
  return (
    <ProveedorSaldo>
      <Esqueleto />
    </ProveedorSaldo>
  )
}

function Esqueleto() {
  const { saldo } = useSaldo()
  const { esAdministrador } = useSesion()
  return (
    <div className="esqueleto">
      <header className="cabecera">
        <span className="marca">EcoScan</span>
        <span className="saldo" aria-label="Saldo de EcoPuntos">{saldo ?? '–'} EcoPuntos</span>
      </header>
      <div className="contenido">
        <Outlet />
      </div>
      <nav className="barra-inferior" aria-label="Secciones">
        {pestanas.filter((r) => esAdministrador || !r.soloAdmin).map((ruta) => (
          <NavLink key={ruta.id} to={ruta.ruta} end>
            <svg viewBox="0 0 24 24" aria-hidden="true">{iconos[ruta.id]}</svg>
            <span>{ruta.pestana}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
