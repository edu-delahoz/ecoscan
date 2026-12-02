import type { ComponentType } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Administracion } from './pantallas/Administracion'
import { Entrar } from './pantallas/Entrar'
import { Inicio } from './pantallas/Inicio'
import { Registro } from './pantallas/Registro'
import { rutas, RUTA_INICIO, type IdRuta } from './rutas'
import { RutaPrivada } from './sesion/RutaPrivada'

// Record<IdRuta, …>: si se añade una ruta al catálogo sin su pantalla, no compila.
const pantallas: Record<IdRuta, ComponentType> = {
  entrar: Entrar,
  registro: Registro,
  inicio: Inicio,
  administracion: Administracion,
}

export function Aplicacion() {
  return (
    <Routes>
      {rutas.map((ruta) => {
        const Pantalla = pantallas[ruta.id]
        return <Route key={ruta.id} path={ruta.ruta} element={<RutaPrivada ruta={ruta}><Pantalla /></RutaPrivada>} />
      })}
      <Route path="*" element={<Navigate to={RUTA_INICIO} replace />} />
    </Routes>
  )
}
