import { expect, test } from '@playwright/test'
import { entrarComo } from './apoyo'

// Usa el código escrito a mano (el respaldo cuando no hay cámara) contra la API real con los datos semilla.
test.use({ viewport: { width: 390, height: 844 }, permissions: ['geolocation'], geolocation: { latitude: 6.25, longitude: -75.58 } })

test('escanear QR-001 muestra la ficha, los EcoPuntos y los puntos cercanos', async ({ page, request }) => {
  await entrarComo(page, request, 'ciudadano')
  await page.goto('/')
  await page.getByRole('button', { name: 'Escribir el código' }).click()
  await page.getByLabel('Código del QR').fill('QR-001')
  await page.getByRole('button', { name: 'Ver ficha' }).click()

  const ficha = page.getByRole('article', { name: 'Botella plástica PET' })
  await expect(ficha).toBeVisible()
  await expect(ficha.getByText('Reciclable')).toBeVisible()
  await expect(ficha.getByRole('region', { name: 'Cómo desecharlo' })).toContainText('caneca blanca')
  await expect(page.getByRole('status')).toContainText('+10 EcoPuntos')

  await page.getByRole('button', { name: 'Ver puntos de reciclaje cercanos' }).click()
  await expect(page.getByRole('list', { name: 'Puntos de reciclaje cercanos' }).getByRole('listitem').first()).toContainText('km')
})

test('un código no registrado avisa y deja escanear otro', async ({ page, request }) => {
  await entrarComo(page, request, 'ciudadano')
  await page.goto('/')
  await page.getByRole('button', { name: 'Escribir el código' }).click()
  await page.getByLabel('Código del QR').fill('NO-EXISTE')
  await page.getByRole('button', { name: 'Ver ficha' }).click()

  await expect(page.getByRole('alert')).toContainText('no está registrado')
  await page.getByRole('button', { name: 'Escanear otro' }).click()
  await expect(page.getByRole('button', { name: 'Abrir cámara' })).toBeVisible()
})
