import { useCallback, useEffect, useState, type SyntheticEvent } from 'react'
import type { Categoria, ProductoEntrada, ProductoSalida } from '../api/ClienteAPI'
import { useSesion } from '../sesion/contexto'
import { CodigoQR } from './CodigoQR'
import { Instrucciones } from './Instrucciones'
import { mensajeDe } from './comun'

type Modo = { tipo: 'cerrado' } | { tipo: 'nuevo' } | { tipo: 'editar'; producto: ProductoSalida }

const VACIO: ProductoEntrada = { codigoQR: '', nombre: '', descripcion: '', marca: '', materialPrincipal: '', categoriaId: 0 }
const CAMPOS_TEXTO = [
  ['codigoQR', 'Código QR'], ['nombre', 'Nombre'], ['descripcion', 'Descripción'], ['marca', 'Marca'], ['materialPrincipal', 'Material principal'],
] as const

function FormularioProducto({ inicial, categorias, alGuardar }: {
  inicial: ProductoSalida | null
  categorias: Categoria[]
  alGuardar: (datos: ProductoEntrada) => Promise<void>
}) {
  const [datos, setDatos] = useState<ProductoEntrada>(inicial ?? VACIO)
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  async function enviar(evento: SyntheticEvent) {
    evento.preventDefault()
    const limpio = { ...datos, ...Object.fromEntries(CAMPOS_TEXTO.map(([campo]) => [campo, datos[campo].trim()])) }
    if (CAMPOS_TEXTO.some(([campo]) => !limpio[campo]) || !limpio.categoriaId) return setError('Completa todos los campos y elige la categoría.')
    setError(null)
    setGuardando(true)
    try {
      await alGuardar(limpio)
    } catch (e) {
      setError(mensajeDe(e, 'No se pudo guardar el producto.'))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form aria-label={inicial ? 'Editar producto' : 'Nuevo producto'} onSubmit={enviar} noValidate>
      {CAMPOS_TEXTO.map(([campo, etiqueta]) => (
        <label key={campo}>{etiqueta}
          {campo === 'descripcion'
            ? <textarea value={datos.descripcion} rows={2} maxLength={500} onChange={(e) => setDatos({ ...datos, descripcion: e.target.value })} />
            : <input value={datos[campo]} maxLength={campo === 'codigoQR' ? 128 : 200} disabled={campo === 'codigoQR' && !!inicial}
                onChange={(e) => setDatos({ ...datos, [campo]: e.target.value })} />}
        </label>
      ))}
      <label>Categoría
        <select value={datos.categoriaId || ''} onChange={(e) => setDatos({ ...datos, categoriaId: Number(e.target.value) })}>
          <option value="">Elige una categoría</option>
          {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
      </label>
      {error && <p role="alert" className="error">{error}</p>}
      <button type="submit" disabled={guardando}>Guardar producto</button>
    </form>
  )
}

/** Productos del catálogo: buscar, crear y editar; al guardar muestra el QR para imprimir y sus instrucciones. */
export function Productos() {
  const { cliente } = useSesion()
  const [productos, setProductos] = useState<ProductoSalida[]>([])
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [modo, setModo] = useState<Modo>({ tipo: 'cerrado' })
  const [aviso, setAviso] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback((texto?: string) => cliente.listarProductos(texto?.trim() || undefined).then(
    setProductos, (e) => setError(mensajeDe(e, 'No se pudieron cargar los productos.'))), [cliente])

  useEffect(() => {
    cargar()
    cliente.categorias().then(setCategorias, (e) => setError(mensajeDe(e, 'No se pudieron cargar las categorías.')))
  }, [cliente, cargar])

  async function guardar(datos: ProductoEntrada) {
    if (modo.tipo === 'editar') {
      // El código QR no se edita: identifica al producto en los QR ya impresos.
      const { nombre, descripcion, marca, materialPrincipal, categoriaId } = datos
      const cambios = { nombre, descripcion, marca, materialPrincipal, categoriaId }
      setModo({ tipo: 'editar', producto: await cliente.actualizarProducto(modo.producto.id, cambios) })
    } else {
      setModo({ tipo: 'editar', producto: await cliente.registrarProducto(datos) })
    }
    setAviso('Producto guardado.')
    await cargar(busqueda)
  }

  const abrir = (siguiente: Modo) => { setAviso(null); setModo(siguiente) }
  const nombreCategoria = (id: number) => categorias.find((c) => c.id === id)?.nombre ?? ''

  return (
    <div className="seccion-admin">
      <form role="search" aria-label="Buscar productos" className="busqueda" onSubmit={(e) => { e.preventDefault(); cargar(busqueda) }}>
        <input type="search" aria-label="Buscar producto" placeholder="Nombre o código" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        <button type="submit">Buscar</button>
      </form>
      <button type="button" onClick={() => abrir({ tipo: 'nuevo' })}>Nuevo producto</button>
      {error && <p className="error">{error}</p>}

      {modo.tipo !== 'cerrado' && (
        <div className="panel-admin">
          <FormularioProducto key={modo.tipo === 'editar' ? modo.producto.id : 'nuevo'} categorias={categorias}
            inicial={modo.tipo === 'editar' ? modo.producto : null} alGuardar={guardar} />
          {aviso && <p role="status">{aviso}</p>}
          {modo.tipo === 'editar' && (
            <>
              <CodigoQR codigo={modo.producto.codigoQR} nombre={modo.producto.nombre} />
              <Instrucciones productoId={modo.producto.id} />
            </>
          )}
          <button type="button" className="secundario" onClick={() => abrir({ tipo: 'cerrado' })}>Cerrar</button>
        </div>
      )}

      <ul aria-label="Productos" className="lista-admin">
        {productos.map((p) => (
          <li key={p.id}>
            <div><strong>{p.nombre}</strong><span className="texto-suave"><code>{p.codigoQR}</code> · {nombreCategoria(p.categoriaId)}</span></div>
            <button type="button" className="secundario" aria-label={`Editar ${p.nombre}`}
              onClick={() => abrir({ tipo: 'editar', producto: p })}>Editar</button>
          </li>
        ))}
      </ul>
    </div>
  )
}
