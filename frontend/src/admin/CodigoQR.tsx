import QRCode from 'qrcode'
import { useEffect, useState } from 'react'

/** QR del código de un producto, listo para imprimir (al imprimir solo sale esta tarjeta). */
export function CodigoQR({ codigo, nombre }: { codigo: string; nombre: string }) {
  const [svg, setSvg] = useState('')

  useEffect(() => {
    let vigente = true
    QRCode.toString(codigo, { type: 'svg', margin: 2, errorCorrectionLevel: 'M' }).then((s) => vigente && setSvg(s), () => {})
    return () => { vigente = false }
  }, [codigo])

  return (
    <div className="tarjeta-qr">
      <figure className="qr-imprimible">
        <div role="img" aria-label={`QR de ${codigo}`} className="qr" dangerouslySetInnerHTML={{ __html: svg }} />
        <figcaption><strong>{nombre}</strong><span>{codigo}</span></figcaption>
      </figure>
      <button type="button" className="secundario" onClick={() => window.print()}>Imprimir QR</button>
    </div>
  )
}
