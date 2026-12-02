import { useState, type FormEvent, type ReactNode } from 'react'
import { ErrorAPI } from '../api/ClienteAPI'

/** Formulario compartido por Entrar y Registro: maneja envío, botón ocupado y el mensaje de error. */
export function FormularioSesion({ titulo, textoBoton, alEnviar, traducirError, children, pie }: {
  titulo: string
  textoBoton: string
  alEnviar: (datos: FormData) => Promise<void>
  traducirError?: (error: ErrorAPI) => string | undefined
  children: ReactNode
  pie?: ReactNode
}) {
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setError(null)
    setEnviando(true)
    try {
      await alEnviar(new FormData(evento.currentTarget))
    } catch (e) {
      setError(e instanceof ErrorAPI ? (traducirError?.(e) ?? e.message) : 'Ocurrió un error inesperado')
      setEnviando(false)
    }
  }

  return (
    <main className="pantalla-sesion">
      <h1>{titulo}</h1>
      <form onSubmit={enviar}>
        {children}
        {error && <p role="alert" className="error">{error}</p>}
        <button type="submit" disabled={enviando}>{textoBoton}</button>
      </form>
      {pie}
    </main>
  )
}
