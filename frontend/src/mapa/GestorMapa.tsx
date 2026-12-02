import { divIcon } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet'
import type { PuntoReciclaje } from '../api/ClienteAPI'
import { COLOR_CANECA, canecasDe } from './categorias'
import type { Ubicacion } from './ubicacion'

const ATRIBUCION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

/** Marcador redondo pintado con el color de las canecas que recibe el punto (en franjas si son varias). */
function iconoDe(punto: PuntoReciclaje) {
  const colores = canecasDe(punto.categoriasAceptadas).map((c) => COLOR_CANECA[c])
  const fondo = colores.length > 1
    ? `linear-gradient(90deg, ${colores.map((c, i) => `${c} ${(i * 100) / colores.length}% ${((i + 1) * 100) / colores.length}%`).join(', ')})`
    : colores[0] ?? 'var(--verde)'
  return divIcon({ className: 'marcador', html: `<span style="background:${fondo}"></span>`, iconSize: [28, 28], iconAnchor: [14, 14] })
}

const iconoUsuario = divIcon({ className: 'marcador-usuario', html: '<span></span>', iconSize: [18, 18], iconAnchor: [9, 9] })

type Coordenadas = { latitud: number; longitud: number }

interface Props {
  centro: Ubicacion
  puntos: PuntoReciclaje[]
  alElegir: (punto: PuntoReciclaje) => void
  /** Si se da, tocar el mapa devuelve esas coordenadas (el panel de administración elige así la ubicación de un punto). */
  alTocarMapa?: (coordenadas: Coordenadas) => void
}

function EscucharToques({ alTocarMapa }: { alTocarMapa: (coordenadas: Coordenadas) => void }) {
  useMapEvents({ click: ({ latlng }) => alTocarMapa({ latitud: latlng.lat, longitud: latlng.lng }) })
  return null
}

/** Mapa de Medellín con teselas de OpenStreetMap y un marcador por punto de reciclaje. */
export function GestorMapa({ centro, puntos, alElegir, alTocarMapa }: Props) {
  return (
    <section aria-label="Mapa de puntos de reciclaje" className="mapa">
      <MapContainer center={[centro.latitud, centro.longitud]} zoom={13} scrollWheelZoom className="lienzo-mapa">
        <TileLayer attribution={ATRIBUCION} url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {alTocarMapa && <EscucharToques alTocarMapa={alTocarMapa} />}
        {!centro.aproximada && (
          <Marker position={[centro.latitud, centro.longitud]} icon={iconoUsuario} title="Tu ubicación" interactive={false} keyboard={false} />
        )}
        {puntos.map((punto) => (
          <Marker key={punto.id} position={[punto.latitud, punto.longitud]} icon={iconoDe(punto)} title={punto.nombre}
            eventHandlers={{ click: () => alElegir(punto) }} />
        ))}
      </MapContainer>
      <ul aria-label="Colores de los marcadores" className="leyenda-mapa">
        {(['Blanca', 'Verde', 'Negra'] as const).map((caneca) => (
          <li key={caneca} className="caneca"><span className={`muestra-caneca caneca-${caneca.toLowerCase()}`} />Caneca {caneca.toLowerCase()}</li>
        ))}
      </ul>
    </section>
  )
}
