# EcoScan

Aplicación web para clasificar residuos en la fuente. El ciudadano escanea el código QR de un producto y EcoScan le dice
de qué material es, en qué caneca va y cómo desecharlo, le muestra los puntos de reciclaje cercanos en un mapa y le
suma EcoPuntos por cada residuo clasificado. El administrador mantiene el catálogo de productos, sus instrucciones y
los puntos de reciclaje.

## Probarla

| Qué | URL |
| --- | --- |
| App web | https://ecoscan-web-0245.onrender.com |
| API REST | https://ecoscan-api-bv4e.onrender.com |
| Documentación interactiva de la API | https://ecoscan-api-bv4e.onrender.com/docs |

Los servicios están en el plan gratuito de Render y se duermen sin uso: la primera carga puede tardar alrededor de un minuto.

La app es instalable (PWA): en el celular, menú del navegador → «Añadir a la pantalla de inicio».

## Cómo se usa

**Ciudadano**

1. **Registro** — crear una cuenta con correo y clave.
2. **Escanear** — apuntar la cámara al QR del producto. Si la cámara no está disponible, «Escribir el código» permite teclearlo
   (productos de ejemplo: `QR-001` botella PET, `QR-002` frasco de vidrio, `QR-003` empaque compostable; QR imprimibles
   en [`docs/qr-demo.pdf`](docs/qr-demo.pdf)).
3. **Ficha del residuo** — categoría, color de la caneca, instrucciones de desecho y puntos de reciclaje recomendados.
   Cada escaneo válido suma EcoPuntos; el saldo aparece en la cabecera.
4. **Mapa** — puntos de reciclaje con su dirección y horario; con la ubicación activada muestra los más cercanos y
   «Cómo llegar» abre la ruta en Google Maps.
5. **Perfil** — saldo de EcoPuntos, historial de escaneos y progreso por categoría.

**Administrador** (Perfil → Administración)

- **Productos** — crear y editar productos (código, nombre, categoría), ver e imprimir su QR.
- **Instrucciones** — añadir y editar los pasos de desecho de cada producto.
- **Puntos de reciclaje** — crear y editar puntos; la ubicación se fija tocando el mapa.

La guía completa para presentar la aplicación está en [`docs/demo.md`](docs/demo.md).

## Tecnología

| Parte | Stack |
| --- | --- |
| Frontend ([`frontend/`](frontend)) | React + TypeScript, Vite, PWA (vite-plugin-pwa), Leaflet para el mapa, html5-qrcode para el escáner |
| Backend ([`backend/`](backend)) | Python 3.11+, FastAPI, SQLAlchemy + Alembic, autenticación con JWT |
| Base de datos | PostgreSQL en producción, SQLite en desarrollo |
| Despliegue | Render (Blueprint en [`render.yaml`](render.yaml)) |

El backend sigue una arquitectura en tres capas (presentación, servicios, dominio) con repositorios intercambiables;
el detalle, los endpoints y las reglas de EcoPuntos están en [`backend/README.md`](backend/README.md).

## Ejecutar en local

**Backend** (requiere [uv](https://docs.astral.sh/uv/)):

```bash
cd backend
uv sync
export ECOSCAN_CLAVE_JWT="una-clave-larga-y-secreta"
uv run uvicorn ecoscan.main:app --reload   # http://localhost:8000/docs
```

Administrador de desarrollo: `admin@ecoscan.co` / `Admin123*`.

**Frontend** (requiere Node y pnpm):

```bash
cd frontend
pnpm install
pnpm dev        # usa la API de VITE_URL_API, o la local por defecto
```

## Pruebas

```bash
cd backend && uv run pytest -q              # unitarias, funcionales y de contrato
cd frontend && pnpm test                    # componentes (Vitest)
cd frontend && pnpm e2e                     # recorridos de punta a punta (Playwright)
```
