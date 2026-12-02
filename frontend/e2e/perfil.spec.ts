import { expect, type Page, test } from '@playwright/test'
import { entrarComo } from './apoyo'

// Contra la API real con los datos semilla: QR-001 (Aprovechables) y QR-002 (Aprovechables reutilizables).
test.use({ viewport: { width: 390, height: 844 } })

async function escanear(page: Page, codigo: string) {
  await page.getByRole('button', { name: 'Escribir el código' }).click()
  await page.getByLabel('Código del QR').fill(codigo)
  await page.getByRole('button', { name: 'Ver ficha' }).click()
  await expect(page.getByRole('status')).toContainText('+10 EcoPuntos')
}

test('escanear dos productos suma 20 EcoPuntos en la cabecera y en el perfil', async ({ page, request }) => {
  await entrarComo(page, request, 'ciudadano')
  await page.goto('/')
  const saldo = page.getByRole('banner').getByLabel('Saldo de EcoPuntos')
  await expect(saldo).toHaveText('0 EcoPuntos')

  await escanear(page, 'QR-001')
  await expect(saldo).toHaveText('10 EcoPuntos')
  await page.goto('/')
  await escanear(page, 'QR-002')
  await expect(saldo).toHaveText('20 EcoPuntos')

  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Perfil' }).click()
  await expect(page.getByRole('region', { name: 'Mis EcoPuntos' })).toContainText('20')
  await expect(page.getByText('2 escaneos')).toBeVisible()
  const historial = page.getByRole('list', { name: 'Historial de escaneos' })
  await expect(historial.getByRole('listitem')).toHaveCount(2)
  await expect(historial.getByRole('listitem').first()).toContainText('QR-002')

  const progreso = page.getByRole('region', { name: 'Mi progreso' })
  await expect(progreso.getByRole('meter', { name: 'Aprovechables: 1 escaneo' })).toBeVisible()
  await expect(progreso.getByRole('meter', { name: 'Aprovechables reutilizables: 1 escaneo' })).toBeVisible()
})

test('un usuario nuevo ve su perfil vacío', async ({ page, request }) => {
  await entrarComo(page, request, 'ciudadano')
  await page.goto('/perfil')
  await expect(page.getByText('Aún no has escaneado productos.')).toBeVisible()
  await expect(page.getByText('Aún no registras progreso')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Mis EcoPuntos' })).toContainText('0')
})
