/** Centro de Medellín: se usa cuando no hay permiso de ubicación. */
export const CENTRO_MEDELLIN = { latitud: 6.2442, longitud: -75.5812 }

export type Ubicacion = { latitud: number; longitud: number; aproximada: boolean }

/** Ubicación del navegador; si no hay permiso (o no responde) devuelve el centro de Medellín marcado como aproximado. */
export function obtenerUbicacion(): Promise<Ubicacion> {
  const respaldo = { ...CENTRO_MEDELLIN, aproximada: true }
  return new Promise((resolver) => {
    if (!navigator.geolocation) return resolver(respaldo)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolver({ latitud: coords.latitude, longitud: coords.longitude, aproximada: false }),
      () => resolver(respaldo),
      { timeout: 10000, maximumAge: 60000 },
    )
  })
}

export const formatoKm = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 })
