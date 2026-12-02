# Guion de la demo de EcoScan

## URLs

| Qué | URL |
| --- | --- |
| App web (Render, `ecoscan-web`) | `https://ecoscan-web-XXXX.onrender.com` ← completar con la URL que muestra Render |
| API (Render, `ecoscan-api`) | https://ecoscan-api-bv4e.onrender.com |
| Documentación interactiva de la API | https://ecoscan-api-bv4e.onrender.com/docs |

El plan gratis de Render duerme el servicio: abrir la API unos minutos antes de la demo (la primera respuesta tarda ~1 min). La base PostgreSQL de Render caduca el **01-ene-2027**.

## Cuentas

- **Administrador:** `admin@ecoscan.co` con la clave puesta en `ECOSCAN_ADMIN_CLAVE` en Render (en local: `Admin123*`).
- **Ciudadano de prueba:** se crea en vivo durante la demo (paso 1), p. ej. `demo@ecoscan.co` / `Clave1234`.

## Material impreso

`docs/qr-demo.pdf`: QR de los productos de ejemplo `QR-001` (botella PET), `QR-002` (frasco de vidrio) y `QR-003` (empaque compostable). Llevarlos impresos; si la cámara falla, el botón «Escribir el código» permite teclearlo.

## Pasos

1. **Registro** — en el celular, abrir la app y crear la cuenta del ciudadano. Se puede instalar como app desde el menú del navegador.
2. **Escaneo** — pestaña Escanear, apuntar a `QR-001` impreso. Suma EcoPuntos (la cabecera muestra el saldo).
3. **Ficha** — se abre la ficha del residuo: categoría, caneca de color y «Cómo desecharlo», con los puntos de reciclaje recomendados.
4. **Mapa** — pestaña Mapa: puntos de reciclaje de Medellín con la leyenda de canecas; tocar uno para ver dirección y horario.
5. **Perfil** — saldo de EcoPuntos, historial de escaneos y progreso por categoría.
6. **Admin crea un producto** — cerrar sesión, entrar como administrador; pestaña Admin → «Nuevo producto» (código, nombre, categoría…) → Guardar. Aparece su QR; añadir una instrucción («Deposítala vacía en la caneca blanca») y pulsar «Imprimir QR» (la vista de impresión deja solo la tarjeta).
7. **Se escanea** — volver a entrar como el ciudadano y escanear el QR recién creado (o escribir su código): la ficha muestra la instrucción que puso el administrador.

Opcional: en Admin → «Puntos de reciclaje» → «Nuevo punto», tocar el mapa para fijar la ubicación y ver que aparece en el Mapa del ciudadano.
