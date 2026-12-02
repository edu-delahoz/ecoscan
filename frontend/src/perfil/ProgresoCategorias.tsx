import type { Progreso } from '../api/ClienteAPI'
import { CATEGORIAS, COLOR_CANECA } from '../mapa/categorias'

const plural = (n: number) => `${n} ${n === 1 ? 'escaneo' : 'escaneos'}`

/** Color de la caneca de una categoría por su nombre (la API de progreso agrupa por nombre). */
function colorDe(nombre: string): string {
  const categoria = Object.values(CATEGORIAS).find((c) => c.nombre === nombre)
  return categoria ? COLOR_CANECA[categoria.caneca] : 'var(--texto-suave)'
}

/** Barras de escaneos por categoría; cada barra es un `meter` con su número en la etiqueta. */
export function ProgresoCategorias({ progreso }: { progreso: Progreso }) {
  const categorias = Object.entries(progreso.escaneosPorCategoria).sort(([, a], [, b]) => b - a)
  return (
    <section className="tarjeta" aria-labelledby="titulo-progreso">
      <h2 id="titulo-progreso">Mi progreso</h2>
      {!progreso.tieneProgreso ? (
        <p className="texto-suave">{progreso.mensaje ?? 'Aún no registras progreso'}</p>
      ) : (
        <>
          <p className="texto-suave">
            {progreso.productosDistintos} {progreso.productosDistintos === 1 ? 'producto distinto' : 'productos distintos'}
          </p>
          <ul className="progreso">
            {categorias.map(([nombre, cantidad]) => {
              const etiqueta = `${nombre}: ${plural(cantidad)}`
              return (
                <li key={nombre}>
                  <span className="progreso-etiqueta" aria-hidden="true">
                    <span>{nombre}</span><span>{cantidad}</span>
                  </span>
                  <div
                    role="meter" aria-label={etiqueta}
                    aria-valuemin={0} aria-valuemax={progreso.totalEscaneos} aria-valuenow={cantidad}
                    className="progreso-barra"
                  >
                    <span style={{ width: `${(cantidad / progreso.totalEscaneos) * 100}%`, background: colorDe(nombre) }} />
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}
