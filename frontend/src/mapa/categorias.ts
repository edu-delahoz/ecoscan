import type { ColorCaneca } from '../api/ClienteAPI'

/** Categorías de los datos semilla (backend/ecoscan/persistencia/datos_semilla.py); la API aún no las expone. */
export const CATEGORIAS: Record<number, { nombre: string; caneca: ColorCaneca }> = {
  1: { nombre: 'Aprovechables', caneca: 'Blanca' },
  2: { nombre: 'Aprovechables reutilizables', caneca: 'Blanca' },
  3: { nombre: 'Orgánicos aprovechables', caneca: 'Verde' },
  4: { nombre: 'No aprovechables', caneca: 'Negra' },
}

export const COLOR_CANECA: Record<ColorCaneca, string> = { Blanca: '#ffffff', Verde: '#2e7d32', Negra: '#212121' }

/** Canecas distintas que recibe un punto, en el orden de sus categorías. */
export function canecasDe(categoriasAceptadas: number[]): ColorCaneca[] {
  const canecas = categoriasAceptadas.map((id) => CATEGORIAS[id]?.caneca).filter((c): c is ColorCaneca => !!c)
  return [...new Set(canecas)]
}
