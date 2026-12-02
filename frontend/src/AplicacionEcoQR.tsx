import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { ProveedorSaldo, useSaldo } from './perfil/saldo'
import { rutas } from './rutas'

const pestanas = rutas.filter((r) => r.pestana)

// Trazos de 24×24 para cada pestaña; una pestaña sin icono muestra solo su etiqueta.
const iconos: Record<string, ReactNode> = {
  inicio: <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16" />,
  mapa: <path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />,
  perfil: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0" />,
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
        {pestanas.map((ruta) => (
          <NavLink key={ruta.id} to={ruta.ruta} end>
            <svg viewBox="0 0 24 24" aria-hidden="true">{iconos[ruta.id]}</svg>
            <span>{ruta.pestana}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
