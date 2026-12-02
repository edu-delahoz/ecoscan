import { expect, test } from '@playwright/test'
import { entrarComo } from './apoyo'

// De punta a punta contra la API real: lo que el administrador registra en el panel lo escanea un ciudadano.
test.use({ viewport: { width: 390, height: 844 } })

test('el administrador crea un producto con instrucción y un ciudadano lo escanea', async ({ browser, request }) => {
  // Sufijo único: el backend en memoria vive toda la corrida y un reintento chocaría con el 409 del código.
  const codigo = `QR-DEMO-1-${Date.now() % 1e6}`

  const admin = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await entrarComo(admin, request, 'admin')
  await admin.goto('/')
  await admin.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Admin' }).click()
  await expect(admin.getByRole('heading', { name: 'Administración' })).toBeVisible()

  await admin.getByRole('button', { name: 'Nuevo producto' }).click()
  const formulario = admin.getByRole('form', { name: 'Nuevo producto' })
  await formulario.getByLabel('Código QR').fill(codigo)
  await formulario.getByLabel('Nombre').fill('Lata de aluminio demo')
  await formulario.getByLabel('Descripción').fill('Lata de gaseosa de 330 ml')
  await formulario.getByLabel('Marca').fill('Genérica')
  await formulario.getByLabel('Material principal').fill('Aluminio')
  await formulario.getByLabel('Categoría').selectOption({ label: 'Aprovechables' })
  await formulario.getByRole('button', { name: 'Guardar producto' }).click()
  await expect(admin.getByRole('img', { name: `QR de ${codigo}` })).toBeVisible()

  const instrucciones = admin.getByRole('region', { name: 'Instrucciones' })
  await instrucciones.getByLabel('Nueva instrucción').fill('Deposítala vacía en la caneca blanca')
  await instrucciones.getByLabel('Tipo').selectOption('DISPOSICION')
  await instrucciones.getByRole('button', { name: 'Añadir instrucción' }).click()
  await expect(instrucciones.getByText('Deposítala vacía en la caneca blanca')).toBeVisible()
  await admin.close()

  const ciudadano = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await entrarComo(ciudadano, request, 'ciudadano')
  await ciudadano.goto('/')
  await expect(ciudadano.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Admin' })).toHaveCount(0)
  await ciudadano.getByRole('button', { name: 'Escribir el código' }).click()
  await ciudadano.getByLabel('Código del QR').fill(codigo)
  await ciudadano.getByRole('button', { name: 'Ver ficha' }).click()
  const ficha = ciudadano.getByRole('article', { name: 'Lata de aluminio demo' })
  await expect(ficha).toBeVisible()
  await expect(ficha.getByRole('region', { name: 'Cómo desecharlo' })).toContainText('Deposítala vacía en la caneca blanca')
})

test('el administrador crea un punto de reciclaje eligiendo la ubicación en el mapa', async ({ page, request }) => {
  const nombre = `Ecopunto demo ${Date.now() % 1e6}`
  await entrarComo(page, request, 'admin')
  await page.goto('/admin')
  await page.getByRole('button', { name: 'Puntos de reciclaje' }).click()
  await page.getByRole('button', { name: 'Nuevo punto' }).click()
  const formulario = page.getByRole('form', { name: 'Nuevo punto' })
  await formulario.getByLabel('Nombre').fill(nombre)
  await formulario.getByLabel('Dirección').fill('Cra 76 # 30-20')
  await formulario.getByLabel('Horarios de atención').fill('L-V 8:00-17:00')
  await formulario.getByRole('checkbox', { name: 'Aprovechables', exact: true }).check()
  await formulario.locator('.lienzo-mapa').click({ position: { x: 120, y: 100 } })
  await expect(formulario.getByLabel('Latitud')).not.toHaveValue('')
  await formulario.getByRole('button', { name: 'Guardar punto' }).click()
  await expect(page.getByRole('list', { name: 'Puntos de reciclaje' })).toContainText(nombre)
})
