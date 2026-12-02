import { EscanerQR } from '../escaneo/EscanerQR'
import { FichaResiduo } from '../escaneo/FichaResiduo'
import { useEscaneo } from '../escaneo/useEscaneo'

/** Pestaña Escanear: escáner de QR y ficha del residuo. */
export function Inicio() {
  const { estado, escanear, reintentar, reiniciar } = useEscaneo()

  return (
    <main>
      <h1>Inicio</h1>
      {estado.tipo === 'listo' && (
        <>
          <p>Escanea el código QR de un empaque para saber cómo desecharlo y ganar EcoPuntos.</p>
          <EscanerQR alLeer={escanear} />
        </>
      )}
      {estado.tipo === 'enviando' && <p aria-busy="true">Buscando el producto…</p>}
      {estado.tipo === 'ficha' && (
        <>
          <FichaResiduo ficha={estado.ficha} puntosOtorgados={estado.puntosOtorgados} />
          <button type="button" className="escanear-otro" onClick={reiniciar}>Escanear otro</button>
        </>
      )}
      {estado.tipo === 'noRegistrado' && (
        <div className="aviso">
          <p role="alert">{estado.mensaje}</p>
          <button type="button" onClick={reiniciar}>Escanear otro</button>
        </div>
      )}
      {(estado.tipo === 'sinRed' || estado.tipo === 'error') && (
        <div className="aviso">
          <p role="alert" className="error">{estado.mensaje}</p>
          <button type="button" onClick={reintentar}>Reintentar</button>
          <button type="button" className="secundario" onClick={reiniciar}>Escanear otro</button>
        </div>
      )}
    </main>
  )
}
