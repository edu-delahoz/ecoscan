// Genera public/icono-192.png y public/icono-512.png (hoja blanca sobre verde EcoScan) sin dependencias.
// Uso: node scripts/iconos.mjs
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const VERDE = [46, 125, 50]
const BLANCO = [255, 255, 255]

const tablaCrc = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
function crc32(datos) {
  let c = 0xffffffff
  for (const b of datos) c = tablaCrc[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function bloque(tipo, datos) {
  const largo = Buffer.alloc(4)
  largo.writeUInt32BE(datos.length)
  const cuerpo = Buffer.concat([Buffer.from(tipo), datos])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(cuerpo))
  return Buffer.concat([largo, cuerpo, crc])
}

// Hoja: intersección de dos círculos (vesica) girada 45°, con la nervadura en verde. La hoja ocupa el
// 60 % central para que el icono sirva también como «maskable».
function color(x, y, lado) {
  const u = (x + 0.5) / lado - 0.5
  const v = (y + 0.5) / lado - 0.5
  const a = (u + v) / Math.SQRT2 // a lo largo de la hoja
  const b = (u - v) / Math.SQRT2 // a lo ancho
  const radio = 0.3
  const separacion = 0.18
  const dentro = Math.hypot(a, b - separacion) < radio && Math.hypot(a, b + separacion) < radio
  if (!dentro) return VERDE
  return Math.abs(b) < 0.012 ? VERDE : BLANCO
}

function png(lado) {
  const filas = []
  for (let y = 0; y < lado; y++) {
    const fila = Buffer.alloc(1 + lado * 3)
    for (let x = 0; x < lado; x++) Buffer.from(color(x, y, lado)).copy(fila, 1 + x * 3)
    filas.push(fila)
  }
  const cabecera = Buffer.alloc(13)
  cabecera.writeUInt32BE(lado, 0)
  cabecera.writeUInt32BE(lado, 4)
  cabecera[8] = 8 // bits por canal
  cabecera[9] = 2 // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloque('IHDR', cabecera),
    bloque('IDAT', deflateSync(Buffer.concat(filas))),
    bloque('IEND', Buffer.alloc(0)),
  ])
}

for (const lado of [192, 512]) writeFileSync(new URL(`../public/icono-${lado}.png`, import.meta.url), png(lado))
