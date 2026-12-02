import { describe, expect, it } from 'vitest'
import openapi from './openapi.json'
import { PREFIJO_API, endpoints } from './ClienteAPI'

// openapi.json se genera desde el backend con `pnpm openapi`: si el backend cambia una ruta, esta prueba lo avisa.
const rutasBackend = openapi.paths as Record<string, Record<string, unknown>>

describe('contrato de ClienteAPI con el backend', () => {
  it('declara endpoints', () => {
    expect(Object.keys(endpoints).length).toBeGreaterThan(0)
  })

  it.each(Object.entries(endpoints))('%s existe en el openapi.json del backend', (_nombre, { metodo, ruta }) => {
    const operaciones = rutasBackend[`${PREFIJO_API}${ruta}`]
    expect(operaciones, `ruta ${ruta} no existe`).toBeDefined()
    expect(operaciones[metodo.toLowerCase()], `${metodo} ${ruta} no existe`).toBeDefined()
  })
})
