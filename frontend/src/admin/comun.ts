/** Texto del error para mostrarlo en el panel (los ErrorAPI traen el mensaje del backend, p. ej. el 409 del QR repetido). */
export function mensajeDe(error: unknown, porDefecto: string): string {
  return error instanceof Error && error.message ? error.message : porDefecto
}

export const TIPOS_INSTRUCCION = { DISPOSICION: 'Disposición', PREPARACION: 'Preparación' } as const
