# EcoScan — Backend (API REST)

Backend en Python (FastAPI) de EcoScan, construido según el *Documento de Análisis y Diseño* (A&D2, v1.0).

## Ejecutar

```bash
uv sync                                    # instala dependencias
export ECOSCAN_CLAVE_JWT="una-clave-larga-y-secreta"
uv run uvicorn ecoscan.main:app --reload   # http://localhost:8000/docs
uv run pytest -q                           # 110 pruebas: unitarias, funcionales (memoria y SQLite) y contrato
```

Los datos se guardan en `ecoscan.db` (SQLite) en la carpeta desde donde se arranca; las tablas se crean solas
al arrancar. Para usar PostgreSQL: `export ECOSCAN_URL_BD="postgresql://usuario:clave@servidor/ecoscan"`
(también acepta el `postgres://...` que entrega Render). Para probar todo contra un PostgreSQL desechable:
`ECOSCAN_URL_BD_PRUEBAS="postgresql://..." uv run pytest -q` (¡borra el esquema `public` de esa base!).

Usuario administrador de desarrollo: `admin@ecoscan.co` / `Admin123*`. Se cambia con `ECOSCAN_ADMIN_CORREO` y `ECOSCAN_ADMIN_CLAVE`.
Datos de ejemplo: `QR-001` (botella PET), `QR-002` (frasco de vidrio), `QR-003` (empaque compostable) y tres puntos de reciclaje ficticios en Medellín.

## Arquitectura (sección 4.1: tres capas)

```
ecoscan/
  api/            Capa de presentación del servidor: rutas REST (ControladorAPI) y esquemas de validación
  servicios/      Lógica de negocio: ServicioAutenticacion, ServicioProductos, ServicioReciclaje,
                  ServicioUbicacion, ServicioPuntos, ServicioConsultas y EcoScanFacade
  dominio/        Entidades (Usuario abstracto, UsuarioComun, Administrador, Producto, CodigoQR...),
                  escáner (State), ficha del residuo (Builder), estrategias (Strategy), eventos (Observer)
  puertos/        Interfaces: IProductoRepository, IUsuarioRepository... e IProveedorMapas
  persistencia/   Repositorios SQL (sql.py, SQLAlchemy), en memoria (memoria.py), migraciones (Alembic) y semilla
  integraciones/  Distancias (Haversine), hash de claves (PBKDF2) y tokens JWT
  contenedor.py   Composición de dependencias (único lugar que elige implementaciones)
```

**Base de datos.** `persistencia/sql.py` tiene una tabla (`Fila*`) y un repositorio (`Repositorio*SQL`) por
interfaz de `puertos/repositorios.py`; traducen filas a entidades, así el dominio no conoce SQLAlchemy.
`contenedor.py` elige la implementación según `ECOSCAN_URL_BD` (`memoria` usa los repositorios en memoria).
Las pruebas de `tests/contrato` exigen el mismo comportamiento a memoria y a SQL, incluidas las restricciones
únicas (correo, código QR y `usuarioId`+`idOperacion`, que impide sumar EcoPuntos dos veces).
Cambiar una tabla: editar `sql.py` y `uv run alembic revision --autogenerate -m "qué cambió"`; revisar la migración.
La semilla (catálogo, puntos y administrador) solo se carga si la base está vacía.

## Endpoints (`/api/v1`)

| Método | Ruta | Acceso | Historia |
|---|---|---|---|
| POST | `/auth/registro`, `/auth/sesion` | público | — |
| POST | `/escaneos` `{codigoLeido, idOperacion}` | usuario | HU 1.2.1, 1.2.2, 1.3.1 |
| GET | `/productos/codigo/{codigoQR}`, `/productos/{id}` | público | HU 2.1.x, 2.2.x |
| GET | `/productos/{id}/instrucciones` | público | HU 2.2.1 |
| GET | `/productos/{id}/puntos-reciclaje?latitud&longitud&radioKm` | público | HU 2.3.1 |
| GET | `/puntos-reciclaje`, `/puntos-reciclaje/cercanos`, `/puntos-reciclaje/{id}` | público | HU 3.1.x, 3.2.1 |
| GET | `/perfil`, `/perfil/ecopuntos`, `/perfil/progreso`, `/perfil/historial` | usuario | HU 4.1.1, 4.2.1, 4.3.1 |
| POST/PUT | `/admin/productos`, `/admin/productos/{id}/instrucciones`, `/admin/instrucciones/{id}`, `/admin/puntos-reciclaje` | administrador | sección 4.3 |

`POST /escaneos` responde con `estado`, que puede ser `BUSCANDO` (no se detectó código: reintentar), `IDENTIFICADO` o `NO_REGISTRADO`. También devuelve la ficha del residuo y los `puntosOtorgados`.

## Reglas de EcoPuntos

- Se otorgan **10 EcoPuntos** por escanear un producto registrado, siempre desde el backend.
- `idOperacion` es un UUID que la app genera en cada escaneo. Si la app reintenta la misma operación, los puntos no se suman dos veces.
- Cada usuario suma puntos por un mismo producto **una vez al día**.

## Decisiones respecto al documento

- Nombres en español y en camelCase en métodos y atributos, como fija la sección 7.1, para que el código coincida con los diagramas aunque PEP 8 recomienda snake_case.
- El escáner (State) se ejecuta en el servidor sobre el texto que leyó la cámara. La app solo captura el código.
- El servicio de mapas se calcula localmente (Haversine) detrás de `IProveedorMapas`. Un proveedor externo de rutas se conecta con otra implementación.
- Pendiente, porque no está en las historias de usuario: canje de recompensas (`Canje`/`Recompensa` del modelo conceptual), despliegue con HTTPS y bitácora de auditoría (sección 7.5, punto 6).
