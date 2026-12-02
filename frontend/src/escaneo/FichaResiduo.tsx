import { useId } from 'react'
import type { ColorCaneca, CondicionMaterial, FichaResiduo as Ficha } from '../api/ClienteAPI'
import { PuntosRecomendados } from './PuntosRecomendados'

const CONDICIONES: Record<CondicionMaterial, string> = {
  RECICLABLE: 'Reciclable',
  REUTILIZABLE: 'Reutilizable',
  COMPOSTABLE: 'Compostable',
  NO_APROVECHABLE: 'No aprovechable',
}

const CANECAS: Record<ColorCaneca, string> = { Blanca: 'blanca', Verde: 'verde', Negra: 'negra' }

/** Ficha del residuo escaneado: qué es, en qué caneca va y cómo prepararlo. */
export function FichaResiduo({ ficha, puntosOtorgados }: { ficha: Ficha; puntosOtorgados: number }) {
  const idDisposicion = useId()
  const idPreparacion = useId()
  const caneca = CANECAS[ficha.colorCaneca] ?? ficha.colorCaneca.toLowerCase()

  return (
    <article aria-label={ficha.nombreProducto} className="ficha">
      {puntosOtorgados > 0 && <p role="status" className="ecopuntos">+{puntosOtorgados} EcoPuntos</p>}
      <h2>{ficha.nombreProducto}</h2>
      <p className="texto-suave">{ficha.descripcion}</p>

      <dl className="datos-ficha">
        <div><dt>Tipo de residuo</dt><dd>{ficha.tipoResiduo}</dd></div>
        <div><dt>Material</dt><dd>{CONDICIONES[ficha.condicionMaterial] ?? ficha.condicionMaterial}</dd></div>
        <div>
          <dt>Dónde va</dt>
          <dd className="caneca"><span className={`muestra-caneca caneca-${caneca}`} aria-hidden="true" />Caneca {caneca}</dd>
        </div>
      </dl>

      <section aria-labelledby={idDisposicion}>
        <h3 id={idDisposicion}>Cómo desecharlo</h3>
        {ficha.instrucciones.map((texto) => <p key={texto}>{texto}</p>)}
      </section>

      <section aria-labelledby={idPreparacion}>
        <h3 id={idPreparacion}>Antes de desecharlo</h3>
        <ul>{ficha.recomendaciones.map((texto) => <li key={texto}>{texto}</li>)}</ul>
      </section>

      {ficha.recomendacionGeneral && <p className="texto-suave">{ficha.recomendacionGeneral}</p>}

      <PuntosRecomendados productoId={ficha.productoId} />
    </article>
  )
}
