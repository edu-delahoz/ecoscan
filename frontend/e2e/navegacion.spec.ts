import { expect, test } from '@playwright/test'
import { rutas } from '../src/rutas'
import { entrarComo } from './apoyo'

// Recorre el catálogo: cada ruta con `pestana` debe aparecer en la barra inferior y llevar a su pantalla
// (las soloAdmin solo para el administrador; e2e/admin.spec.ts entra por la pestaña Admin).
const pestanas = rutas.filter((r) => r.pestana && !r.soloAdmin)

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

test('el catálogo declara las pestañas de la barra inferior', () => {
  expect(pestanas.map((r) => r.pestana)).toEqual(['Escanear', 'Mapa', 'Perfil'])
  expect(rutas.filter((r) => r.pestana && r.soloAdmin).map((r) => r.pestana)).toEqual(['Admin'])
})

test('la barra inferior lleva a cada pestaña sin scroll horizontal', async ({ page, request }) => {
  await entrarComo(page, request, 'ciudadano')
  await page.goto('/')
  const barra = page.getByRole('navigation', { name: 'Secciones' })
  await expect(barra).toBeVisible()
  const caja = await barra.boundingBox()
  expect(caja!.y + caja!.height).toBeGreaterThan(844 - 2)

  for (const ruta of pestanas) {
    await barra.getByRole('link', { name: ruta.pestana }).click()
    await expect(page).toHaveURL(new RegExp(`${ruta.ruta}$`))
    await expect(page.getByRole('heading', { level: 1, name: ruta.titulo })).toBeVisible()
    await expect(barra.getByRole('link', { name: ruta.pestana })).toHaveAttribute('aria-current', 'page')
    const desborda = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(desborda).toBe(false)
  }
})

test('la cabecera muestra los EcoPuntos y se puede salir desde Perfil', async ({ page, request }) => {
  await entrarComo(page, request, 'ciudadano')
  await page.goto('/perfil')
  await expect(page.getByRole('banner')).toContainText('EcoPuntos')
  await page.getByRole('button', { name: 'Salir' }).click()
  await expect(page).toHaveURL(/\/entrar$/)
})

test('el manifest responde con nombre, modo standalone e iconos', async ({ page, request }) => {
  await page.goto('/entrar')
  const enlace = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(enlace).toBeTruthy()
  const respuesta = await request.get(new URL(enlace!, page.url()).toString())
  expect(respuesta.ok()).toBe(true)
  const manifest = await respuesta.json()
  expect(manifest.name).toBe('EcoScan')
  expect(manifest.display).toBe('standalone')
  const tamanos = manifest.icons.map((i: { sizes: string }) => i.sizes)
  expect(tamanos).toEqual(expect.arrayContaining(['192x192', '512x512']))
  for (const icono of manifest.icons) {
    const archivo = await request.get(new URL(icono.src, page.url()).toString())
    expect(archivo.ok()).toBe(true)
  }
})
