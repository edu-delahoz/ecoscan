# Backlog EcoScan (proyecto de Juan Esteban Rivera, A&D2 UdeA)

Decisiones (01-dic-2026, con Eduardo): el curso no exige tecnologías; se elige lo más fácil de explicar y exponer.
Backend Python/FastAPI · SQLAlchemy con **SQLite en local** y **PostgreSQL en Render** (el mismo código) · despliegue en **Render**.

Estado: 02-dic-2026, **S3 cerrada**: API en https://ecoscan-api-bv4e.onrender.com (`/docs`), datos en el PostgreSQL de Render (caduca a los 30 días de creado: 01-ene-2027). No hay sesiones definidas después de S3.
- Para retomar (2026-12-02): la API ya guarda los datos en una base de datos de verdad (un archivo SQLite en local, PostgreSQL cuando se le da la URL) y se probó que no se pierden al reiniciar. Toda la suite pasa contra los dos motores. Lo siguiente es subir el código a GitHub y desplegar en Render; antes hay que preguntar a Eduardo en qué cuenta de GitHub va. Nada roto.

Decisiones de S2: las migraciones se aplican al arrancar la app (no hace falta `alembic upgrade` aparte en Render); columnas en camelCase como en el código; la memoria se queda para pruebas rápidas (`ECOSCAN_URL_BD=memoria`).
Trampas: importar `main.py` creaba `ecoscan.db` (resuelto con lifespan); Render entrega `postgres://`, que SQLAlchemy no acepta (lo corrige `normalizarUrl`); `ECOSCAN_URL_BD_PRUEBAS` borra el esquema `public` de esa base.

## S1 — Backend base · cerrada
- [x] [código] API REST según el documento de diseño — `juanes/ecoscan/backend`, repositorios en memoria detrás de `ecoscan/puertos/repositorios.py`
- [x] [prueba] UT-01..08, FT-02..09 y permisos por rol — 37/37 en verde (antes en rojo: no existía el paquete)

Resultado: API funcional con 20 rutas. Los datos viven en memoria y se pierden al reiniciar. Sin git.

## S2 — Base de datos · cerrada (Opus) · rama `s2-base-datos`
Se espera: los datos sobreviven a un reinicio. En local se usa SQLite sin configurar nada y, con `ECOSCAN_URL_BD`, PostgreSQL. Se comprueba con la suite completa en verde contra los dos tipos de repositorio y registrando un usuario, reiniciando y viéndolo seguir ahí.

- [x] [repo] Control de versiones — `git init` en `juanes/ecoscan`, `.gitignore` (`.venv`, `*.db`, `__pycache__`, `.env`), commit inicial `4658e6f` en `main`; ramas `develop` y `s2-base-datos` (el hook guardia-ramas no deja commits en `main`)
- [x] [prueba] Primero, pruebas de contrato de los repositorios, viéndolas fallar — `tests/contrato/test_repositorios.py` parametrizado (memoria / SQLite temporal / PostgreSQL si `ECOSCAN_URL_BD_PRUEBAS`). Rojo: memoria 3 (unicidad de correo, QR y operación), SQLite 22/22 (sin módulo), `test_contenedor.py` sin colectar
- [x] [código] Tablas y repositorios SQL — `ecoscan/persistencia/sql.py`: tablas `Fila*` separadas de las entidades + 7 `Repositorio*SQL`; `CodigoQR` va en la fila del producto; `categoriasAceptadas` → tabla `puntoCategoria`; únicos y llaves foráneas (también en SQLite); la memoria ahora también hace cumplir la unicidad
- [x] [código] Migraciones y datos de ejemplo — Alembic en `ecoscan/persistencia/migraciones` (migración `0001`), `alembic.ini` en `backend/`; `test_migraciones_coinciden_con_los_modelos` detecta si una tabla cambia sin migración; semilla y admin solo si faltan
- [x] [código] Elegir el motor por variable de entorno — `contenedor.py` lee `ECOSCAN_URL_BD` (por defecto `sqlite:///ecoscan.db`, `memoria` para pruebas) y aplica las migraciones al arrancar; `normalizarUrl` pasa `postgres://` y `postgresql://` a `postgresql+psycopg://`
- [x] [prueba] Suite completa en verde y reinicio conservando datos — 110 pasan (155 con PostgreSQL 16); uvicorn: registrar, reiniciar, la sesión da 200 y el registro repetido 409
- [x] [código] (añadido en S2) La app crea el contenedor al arrancar (lifespan), no al importar `main.py` — antes importar el módulo creaba `ecoscan.db`
- [x] [código] (añadido en S2) `ServicioPuntos.acreditarPuntos` devuelve False si la BD rechaza una operación repetida (dos peticiones simultáneas)
- [x] [prueba] (añadido en S2) Las pruebas funcionales corren dos veces: memoria y SQLite (y PostgreSQL con `ECOSCAN_URL_BD_PRUEBAS`)

Resultado: cumplido. Los datos viven en `backend/ecoscan.db` y sobreviven al reinicio; el mismo código pasó la suite completa contra SQLite y contra PostgreSQL 16 (Docker en el Mac, el PC no respondía), y `alembic upgrade head` con una URL `postgres://` crea las 8 tablas. Sin remoto todavía: `s2-base-datos` sin fusionar a `develop`. Archivos: `persistencia/sql.py`, `persistencia/memoria.py`, `persistencia/migraciones/`, `alembic.ini`, `contenedor.py`, `main.py`, `servicios/puntos.py`, `tests/conftest.py`, `tests/contrato/`, `README.md`, `pyproject.toml`.

Después: **S3**

## S3 — Despliegue en Render · cerrada (Opus) · ramas `s3-despliegue` → `develop` → `main`
Se espera: la API responde en una URL pública de Render, con `/docs` y con los datos en el PostgreSQL de Render. Se comprueba con `tests/despliegue/test_humo.py` en verde apuntando a esa URL y viendo que un usuario registrado sigue tras un redespliegue.

- [x] [prueba] Primero, prueba de humo del despliegue, viéndola fallar — `backend/tests/despliegue/test_humo.py`, se salta si no hay `ECOSCAN_URL_DESPLIEGUE`; con ella: `/salud` 200, `/docs` 200, registro con correo aleatorio 201, sesión 200, `POST /api/v1/escaneos` con `QR-001` da la ficha; contra `http://localhost:8000` sin servidor debe fallar (anotar cuántas)
- [x] [revisión] Dónde vive el código — preguntar a Eduardo en qué cuenta de GitHub se sube `juanes/ecoscan` (Render despliega desde GitHub); fusionar `s2-base-datos` en `develop` (y `main` para Render), crear el repo y `git push`
- [x] [infra] Blueprint de Render — `render.yaml` en la raíz: web service Python con `rootDir: backend`, build `pip install uv && uv sync --frozen --no-dev`, start `uv run --no-sync uvicorn ecoscan.main:app --host 0.0.0.0 --port $PORT` (las migraciones ya corren al arrancar, ver `contenedor.py`), base PostgreSQL con `ECOSCAN_URL_BD` desde `fromDatabase.connectionString`; `ECOSCAN_CLAVE_JWT` con `generateValue: true` y `ECOSCAN_ADMIN_CLAVE` con `sync: false`; fijar Python ≥ 3.11 (`.python-version` o `PYTHON_VERSION`)
- [x] [revisión] Avisar que el PostgreSQL gratis de Render caduca (comprobar plazo vigente en la documentación) y que el servicio gratis se duerme tras inactividad (primer pedido lento, importa el día de la exposición)
Notas S3 (02-dic-2026, Opus):
- Humo: sin `ECOSCAN_URL_DESPLIEGUE` se salta (3); contra `localhost:8000` sin servidor **2 fallaban** (rojo). Contra uvicorn local con SQLite: 2 verdes, y tras reiniciar el servidor `ECOSCAN_CORREO_HUMO=<correo>` también verde (3/3). Suite completa 110 passed, 5 skipped.
- Repo: `https://github.com/edu-delahoz/ecoscan` (privado). `develop` = S2+S3 (fast-forward), subidas también `s2-base-datos` y `s3-despliegue`. **`main` no se subió**: el hook `guardia-ramas` prohíbe push directo a `main`, y en un repo nuevo `main` no existe para abrir PR. Falta que Eduardo lo cree (ver casilla añadida).
- Blueprint: `render.yaml` en la raíz, región `virginia` (la más cercana a Colombia), `healthCheckPath: /salud`, `PYTHON_VERSION=3.12.8` + `backend/.python-version`. Start con `.venv/bin/uvicorn …` en vez de `uv run --no-sync`, para no depender de que `uv` siga instalado en el runtime. Build+start simulados en copia limpia sin dev: `/salud` ok.
- Plan gratis (docs de Render, consultadas 02-dic-2026): el **PostgreSQL gratis caduca a los 30 días** de creado (+14 días de gracia para pasar a pago; luego se borra con los datos) → crearlo ≤ 30 días antes de la exposición, o pasarlo a pago. El **web service gratis se duerme tras 15 min** sin tráfico y tarda ~1 min en despertar → abrir `/salud` unos minutos antes de exponer. 750 h gratis/mes por workspace.
- [x] [infra] Crear `main` en GitHub desde `develop` (añadido en S3; hecho por Eduardo el 02-dic-2026) — Eduardo, en su terminal: `cd juanes/ecoscan && git push origin develop:main` (el hook solo frena a Claude); o desplegar desde `develop` cambiando la rama en Render
- [x] [infra] Desplegar el Blueprint (añadido en S3; hecho por Eduardo, URL https://ecoscan-api-bv4e.onrender.com) — Eduardo: Render → New → Blueprint → repo `edu-delahoz/ecoscan` (dar acceso a la app de Render en GitHub), rama `main`; rellenar `ECOSCAN_ADMIN_CLAVE`; esperar el primer deploy y pasar la URL `https://….onrender.com`
- [x] [prueba] Humo contra Render en verde y datos tras redesplegar — `ECOSCAN_URL_DESPLIEGUE=https://….onrender.com uv run pytest -q tests/despliegue`; redesplegar y volver a correrla con `ECOSCAN_CORREO_HUMO=<correo impreso con -s>` (el usuario debe seguir iniciando sesión); anotar la URL aquí

Resultado: cumplido. API pública en **https://ecoscan-api-bv4e.onrender.com** (`/docs`, admin `admin@ecoscan.co` con la clave que Eduardo puso en `ECOSCAN_ADMIN_CLAVE`). Humo contra Render 2/2; tras un *Manual Deploy* el usuario `humo-66a52f2d44@ecoscan.co` sigue iniciando sesión (3/3), así que los datos viven en el PostgreSQL `ecoscan-bd` (región virginia). La base gratis caduca el **01-ene-2027** (+14 días de gracia): si la exposición es después, recrearla o pasarla a pago. El servicio se duerme tras 15 min: abrir `/salud` antes de exponer.

Prompt:
```text
Proyecto EcoScan: lee juanes/ecoscan/BACKLOG.md y ejecuta la sesión S3 (despliegue en Render) casilla por casilla, con la prueba de humo primero.
Backend en juanes/ecoscan/backend (FastAPI, uv, SQLAlchemy + Alembic; ECOSCAN_URL_BD elige la base). Plugins/MCP: ninguno (Chrome solo si hace falta revisar el panel de Render).
Al terminar, o si recibes el aviso de contexto, ejecuta /relevo.
```
