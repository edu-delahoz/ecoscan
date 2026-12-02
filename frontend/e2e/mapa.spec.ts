import { expect, test } from '@playwright/test'
import { entrarComo } from './apoyo'

// Contra la API real con los datos semilla; la ubicación queda en Laureles/Estadio.
test.use({ viewport: { width: 390, height: 844 }, permissions: ['geolocation'], geolocation: { latitude: 6.25, longitude: -75.58 } })

test('el mapa lista los puntos cercanos y al tocar un marcador muestra su detalle', async ({ page, request }) => {
  await entrarComo(page, request, 'ciudadano')
  await page.goto('/mapa')

  const lista = page.getByRole('list', { name: 'Puntos de reciclaje cercanos' })
  await expect(lista.getByRole('listitem').first()).toContainText('Punto Limpio Laureles')
  await expect(lista.getByRole('listitem').first()).toContainText('km')

  const mapa = page.getByRole('region', { name: 'Mapa de puntos de reciclaje' })
  await expect(mapa.getByRole('link', { name: 'OpenStreetMap' })).toBeVisible()
  await mapa.getByRole('button', { name: 'Estación de Reciclaje El Poblado' }).click()

  const detalle = page.getByRole('article', { name: 'Estación de Reciclaje El Poblado' })
  await expect(detalle).toContainText('Cra 43A # 10-50')
  await expect(detalle.getByRole('link', { name: 'Cómo llegar' })).toHaveAttribute('href', /google\.com\/maps\/dir\/.*6\.2088,-75\.5674/)
})

test('el filtro de radio cambia los puntos cercanos', async ({ page, request }) => {
  await entrarComo(page, request, 'ciudadano')
  await page.goto('/mapa')

  const lista = page.getByRole('list', { name: 'Puntos de reciclaje cercanos' })
  await expect(lista).toContainText('Punto Limpio Laureles')
  await page.getByRole('radio', { name: '1 km' }).check()
  await expect(page.getByText('No hay puntos de reciclaje a menos de 1 km.')).toBeVisible()
  await page.getByRole('radio', { name: '5 km' }).check()
  await expect(lista).toContainText('Estación de Reciclaje El Poblado')
})
