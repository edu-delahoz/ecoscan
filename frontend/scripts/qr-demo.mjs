// Genera docs/qr-demo.pdf con los QR de los productos semilla, para imprimirlos y probar el escáner.
// Uso: node scripts/qr-demo.mjs   (necesita el Chromium de Playwright: pnpm exec playwright install chromium)
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import QRCode from 'qrcode'

// Espejo de backend/ecoscan/persistencia/datos_semilla.py
const PRODUCTOS = [
  ['QR-001', 'Botella plástica PET'],
  ['QR-002', 'Frasco de vidrio'],
  ['QR-003', 'Empaque compostable de café'],
]

const salida = resolve(dirname(fileURLToPath(import.meta.url)), '../../docs/qr-demo.pdf')

const tarjetas = await Promise.all(PRODUCTOS.map(async ([codigo, nombre]) => {
  const svg = await QRCode.toString(codigo, { type: 'svg', margin: 2, errorCorrectionLevel: 'M' })
  return `<figure>${svg}<figcaption><strong>${nombre}</strong><span>${codigo}</span></figcaption></figure>`
}))

const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>QR de demostración EcoScan</title>
<style>
  body { font-family: system-ui, sans-serif; margin: 0; color: #1c2b1e; }
  h1 { font-size: 18pt; margin: 0 0 4mm; color: #2e7d32; }
  p { margin: 0 0 8mm; }
  main { display: grid; grid-template-columns: 1fr 1fr; gap: 10mm; }
  figure { margin: 0; border: 1px dashed #9e9e9e; padding: 6mm; text-align: center; break-inside: avoid; }
  svg { width: 60mm; height: 60mm; }
  figcaption { display: grid; gap: 1mm; margin-top: 2mm; }
</style></head>
<body>
  <h1>EcoScan · QR de demostración</h1>
  <p>Recorta cada código y escanéalo desde Inicio → «Abrir cámara». Si la cámara falla, escribe el código.</p>
  <main>${tarjetas.join('')}</main>
</body></html>`

mkdirSync(dirname(salida), { recursive: true })
const navegador = await chromium.launch()
try {
  const pagina = await navegador.newPage()
  await pagina.setContent(html)
  await pagina.pdf({ path: salida, format: 'A4', margin: { top: '15mm', bottom: '15mm', left: '15mm', right: '15mm' } })
} finally {
  await navegador.close()
}
console.log(`QR de demostración en ${salida}`)
