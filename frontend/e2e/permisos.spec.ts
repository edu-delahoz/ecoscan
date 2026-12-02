import { expect, test } from '@playwright/test'
import { rutas } from '../src/rutas'
import { entrarComo } from './apoyo'

// Recorre solo el catálogo: cada pantalla nueva que se añada a src/rutas.ts queda cubierta al nacer.
const privadas = rutas.filter((r) => r.privada)
const soloAdmin = rutas.filter((r) => r.soloAdmin)

test('el catálogo tiene rutas privadas y de administrador', () => {
  expect(privadas.length).toBeGreaterThan(0)
  expect(soloAdmin.length).toBeGreaterThan(0)
})

for (const ruta of privadas) {
  test(`sin sesión, ${ruta.ruta} manda a /entrar`, async ({ page }) => {
    await page.goto(ruta.ruta)
    await expect(page).toHaveURL(/\/entrar$/)
  })
}

for (const ruta of soloAdmin) {
  test(`ciudadano en ${ruta.ruta} vuelve al inicio`, async ({ page, request }) => {
    await entrarComo(page, request, 'ciudadano')
    await page.goto(ruta.ruta)
    await expect(page).toHaveURL(/\/$/)
  })

  test(`administrador entra a ${ruta.ruta}`, async ({ page, request }) => {
    await entrarComo(page, request, 'admin')
    await page.goto(ruta.ruta)
    await expect(page).toHaveURL(new RegExp(`${ruta.ruta}$`))
    await expect(page.getByRole('heading', { name: ruta.titulo })).toBeVisible()
  })
}

for (const ruta of privadas.filter((r) => !r.soloAdmin)) {
  test(`ciudadano entra a ${ruta.ruta}`, async ({ page, request }) => {
    await entrarComo(page, request, 'ciudadano')
    await page.goto(ruta.ruta)
    await expect(page.getByRole('heading', { name: ruta.titulo })).toBeVisible()
  })
}
