import { useEffect, useId, useRef, useState, type FormEvent } from 'react'

type Modo = 'inicio' | 'camara' | 'escrito'

const ID_VISOR = 'visor-qr'

/** Lector de QR con la cámara trasera (html5-qrcode); si no hay cámara o se niega, se escribe el código. */
export function EscanerQR({ alLeer }: { alLeer: (codigo: string) => void }) {
  const [modo, setModo] = useState<Modo>('inicio')
  const [aviso, setAviso] = useState<string | null>(null)

  if (modo === 'camara') {
    return (
      <section aria-label="Escáner de QR" className="escaner">
        <Camara
          alLeer={alLeer}
          alFallar={() => {
            setAviso('No pudimos usar la cámara. Escribe el código que aparece bajo el QR.')
            setModo('escrito')
          }}
        />
        <button type="button" className="secundario" onClick={() => setModo('escrito')}>Escribir el código</button>
      </section>
    )
  }

  if (modo === 'escrito') return <CodigoEscrito alLeer={alLeer} aviso={aviso} alVolver={() => setModo('inicio')} />

  return (
    <section aria-label="Escáner de QR" className="escaner">
      <button type="button" onClick={() => { setAviso(null); setModo('camara') }}>Abrir cámara</button>
      <button type="button" className="secundario" onClick={() => setModo('escrito')}>Escribir el código</button>
    </section>
  )
}

function Camara({ alLeer, alFallar }: { alLeer: (codigo: string) => void; alFallar: () => void }) {
  // Las funciones van en refs para que la cámara no se reinicie en cada render del padre.
  const avisos = useRef({ alLeer, alFallar })
  useEffect(() => { avisos.current = { alLeer, alFallar } })

  useEffect(() => {
    let cancelado = false
    let detener: (() => Promise<void>) | null = null

    void (async () => {
      try {
        const { Html5Qrcode } = await import('html5-qrcode')
        if (cancelado) return
        const lector = new Html5Qrcode(ID_VISOR)
        await lector.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          (texto) => {
            if (cancelado) return
            cancelado = true
            void lector.stop().catch(() => {}).finally(() => avisos.current.alLeer(texto))
          },
          () => {},
        )
        detener = () => lector.stop()
        if (cancelado) void detener().catch(() => {})
      } catch {
        if (!cancelado) avisos.current.alFallar()
      }
    })()

    return () => {
      cancelado = true
      void detener?.().catch(() => {})
    }
  }, [])

  return <div id={ID_VISOR} className="visor-qr" />
}

function CodigoEscrito({ alLeer, aviso, alVolver }: { alLeer: (codigo: string) => void; aviso: string | null; alVolver: () => void }) {
  const [codigo, setCodigo] = useState('')
  const idCampo = useId()

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (codigo.trim()) alLeer(codigo)
  }

  return (
    <form onSubmit={enviar}>
      {aviso && <p className="error">{aviso}</p>}
      <label htmlFor={idCampo}>Código del QR</label>
      <input id={idCampo} value={codigo} onChange={(e) => setCodigo(e.target.value)} autoCapitalize="characters" autoComplete="off" required />
      <button type="submit">Ver ficha</button>
      <button type="button" className="secundario" onClick={alVolver}>Volver</button>
    </form>
  )
}
