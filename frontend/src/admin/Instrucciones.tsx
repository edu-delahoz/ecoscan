import { useEffect, useId, useState, type SyntheticEvent } from 'react'
import type { InstruccionSalida, TipoInstruccion } from '../api/ClienteAPI'
import { useSesion } from '../sesion/contexto'
import { mensajeDe, TIPOS_INSTRUCCION } from './comun'

function SelectorTipo({ etiqueta, valor, alCambiar }: { etiqueta: string; valor: TipoInstruccion; alCambiar: (t: TipoInstruccion) => void }) {
  return (
    <label>{etiqueta}
      <select value={valor} onChange={(e) => alCambiar(e.target.value as TipoInstruccion)}>
        {Object.entries(TIPOS_INSTRUCCION).map(([tipo, texto]) => <option key={tipo} value={tipo}>{texto}</option>)}
      </select>
    </label>
  )
}

/** Instrucciones de un producto: las de disposición salen en la ficha como «Cómo desecharlo»; las de preparación, como recomendaciones. */
export function Instrucciones({ productoId }: { productoId: number }) {
  const { cliente } = useSesion()
  const idTitulo = useId()
  const [instrucciones, setInstrucciones] = useState<InstruccionSalida[]>([])
  const [nueva, setNueva] = useState('')
  const [tipoNueva, setTipoNueva] = useState<TipoInstruccion>('DISPOSICION')
  const [editando, setEditando] = useState<InstruccionSalida | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let vigente = true
    cliente.instruccionesDeProducto(productoId).then(
      (lista) => vigente && setInstrucciones(lista),
      (e) => vigente && setError(mensajeDe(e, 'No se pudieron cargar las instrucciones.')),
    )
    return () => { vigente = false }
  }, [cliente, productoId])

  async function anadir(evento: SyntheticEvent) {
    evento.preventDefault()
    if (!nueva.trim()) return setError('Escribe la instrucción.')
    setError(null)
    try {
      const creada = await cliente.registrarInstruccion(productoId, { descripcion: nueva.trim(), tipoDisposicion: tipoNueva })
      setInstrucciones((lista) => [...lista, creada])
      setNueva('')
    } catch (e) {
      setError(mensajeDe(e, 'No se pudo añadir la instrucción.'))
    }
  }

  async function guardar(evento: SyntheticEvent) {
    evento.preventDefault()
    if (!editando) return
    if (!editando.descripcion.trim()) return setError('Escribe la instrucción.')
    setError(null)
    try {
      const guardada = await cliente.actualizarInstruccion(editando.id,
        { descripcion: editando.descripcion.trim(), tipoDisposicion: editando.tipoDisposicion })
      setInstrucciones((lista) => lista.map((i) => (i.id === guardada.id ? guardada : i)))
      setEditando(null)
    } catch (e) {
      setError(mensajeDe(e, 'No se pudo guardar la instrucción.'))
    }
  }

  return (
    <section aria-labelledby={idTitulo} className="panel-admin">
      <h2 id={idTitulo}>Instrucciones</h2>
      {instrucciones.length === 0 ? <p className="texto-suave">Este producto aún no tiene instrucciones.</p> : (
        <ul aria-label="Instrucciones del producto" className="lista-admin">
          {instrucciones.map((i) => (
            <li key={i.id}>
              {editando?.id === i.id ? (
                <form aria-label="Editar instrucción" onSubmit={guardar}>
                  <label>Texto de la instrucción
                    <textarea value={editando.descripcion} rows={2} maxLength={500}
                      onChange={(e) => setEditando({ ...editando, descripcion: e.target.value })} />
                  </label>
                  <SelectorTipo etiqueta="Tipo de la instrucción" valor={editando.tipoDisposicion}
                    alCambiar={(t) => setEditando({ ...editando, tipoDisposicion: t })} />
                  <div className="acciones">
                    <button type="submit">Guardar instrucción</button>
                    <button type="button" className="secundario" onClick={() => setEditando(null)}>Cancelar</button>
                  </div>
                </form>
              ) : (
                <>
                  <div><span className="etiqueta-tipo">{TIPOS_INSTRUCCION[i.tipoDisposicion]}</span><p>{i.descripcion}</p></div>
                  <button type="button" className="secundario" aria-label={`Editar instrucción: ${i.descripcion}`}
                    onClick={() => setEditando(i)}>Editar</button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      <form aria-label="Añadir instrucción" onSubmit={anadir}>
        <label>Nueva instrucción
          <textarea value={nueva} rows={2} maxLength={500} onChange={(e) => setNueva(e.target.value)} />
        </label>
        <SelectorTipo etiqueta="Tipo" valor={tipoNueva} alCambiar={setTipoNueva} />
        <button type="submit">Añadir instrucción</button>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
    </section>
  )
}
