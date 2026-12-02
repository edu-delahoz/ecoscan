import type { ComponentType } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AplicacionEcoQR } from './AplicacionEcoQR'
import { Administracion } from './pantallas/Administracion'
import { Entrar } from './pantallas/Entrar'
import { Inicio } from './pantallas/Inicio'
import { Mapa } from './pantallas/Mapa'
import { Perfil } from './pantallas/Perfil'
import { Registro } from './pantallas/Registro'
import { rutas, RUTA_INICIO, type IdRuta, type Ruta } from './rutas'
import { RutaPrivada } from './sesion/RutaPrivada'

// Record<IdRuta, …>: si se añade una ruta al catálogo sin su pantalla, no compila.
const pantallas: Record<IdRuta, ComponentType> = {
  entrar: Entrar,
  registro: Registro,
  inicio: Inicio,
  mapa: Mapa,
  perfil: Perfil,
  administracion: Administracion,
}

function ruta(r: Ruta) {
  const Pantalla = pantallas[r.id]
  return <Route key={r.id} path={r.ruta} element={<RutaPrivada ruta={r}><Pantalla /></RutaPrivada>} />
}

export function Aplicacion() {
  return (
    <Routes>
      {rutas.filter((r) => !r.privada).map(ruta)}
      {/* Las pantallas privadas van dentro del esqueleto con cabecera y barra inferior. */}
      <Route element={<AplicacionEcoQR />}>{rutas.filter((r) => r.privada).map(ruta)}</Route>
      <Route path="*" element={<Navigate to={RUTA_INICIO} replace />} />
    </Routes>
  )
}
