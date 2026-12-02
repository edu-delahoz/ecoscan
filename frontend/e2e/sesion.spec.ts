import { expect, test } from '@playwright/test'
import { correoUnico } from './apoyo'

test('registrarse, recargar con la sesión viva y salir', async ({ page }) => {
  await page.goto('/registro')
  await page.getByLabel('Nombre').fill('Juana Recicla')
  await page.getByLabel('Correo').fill(correoUnico('e2e'))
  await page.getByLabel('Clave').fill('Clave1234')
  await page.getByRole('button', { name: 'Crear cuenta' }).click()

  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('heading', { name: 'Inicio' })).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Inicio' })).toBeVisible()

  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Perfil' }).click()
  await page.getByRole('button', { name: 'Salir' }).click()
  await expect(page).toHaveURL(/\/entrar$/)
  await page.goto('/')
  await expect(page).toHaveURL(/\/entrar$/)
})

test('entrar con clave incorrecta muestra el error del backend', async ({ page }) => {
  await page.goto('/entrar')
  await page.getByLabel('Correo').fill('admin@ecoscan.co')
  await page.getByLabel('Clave').fill('incorrecta')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('alert')).toContainText('Correo o clave incorrectos')
})
