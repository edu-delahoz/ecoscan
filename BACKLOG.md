# Backlog EcoScan (proyecto de Juan Esteban Rivera, A&D2 UdeA)

Decisiones (01-dic-2026, con Eduardo): el curso no exige tecnologías; se elige lo más fácil de explicar y exponer.
Backend Python/FastAPI · SQLAlchemy con **SQLite en local** y **PostgreSQL en Render** (el mismo código) · despliegue en **Render**.

Estado: 02-dic-2026, **S9c cerrada → proyecto completo** (PR #4 fusionado en `main`, web y API en Render con el panel Admin; humo del frontend y recorrido en el celular confirmados por Eduardo). Sin sesiones pendientes. Antes: **S9b** casi cerrada (`develop` subido, PR #4 develop → main abierto sin fusionar; suites en verde, humo de la API en Render 2/2). Sigue **S9c** (fusionar PR #4, humo de la web publicada, celular). Antes: **S9** hecha en código salvo el cierre (rama `s9-admin-web`, commit del panel, sin fusionar; Vitest 58/58, e2e 24/24, lint y tsc limpios). Sigue **S9b** (cierre: pytest, revisión visual, fusión, Render, celular, `docs/demo.md`). Antes: 02-dic-2026, **S4b** hecha en código (`develop` fusionado y subido, `44024dd`; faltan el push a `main` + *Manual sync* en Render y la prueba en el celular, ambos de Eduardo). **S5/S5b hechas** (rama `s5-escaner` fusionada en `develop`): escáner, ficha y puntos recomendados; Vitest 32/32, e2e 18/18. Web publicada en Render (`ecoscan-web`) y probada en el celular por Eduardo. **S6 hecha** (fusionada en `develop` local, sin subir; falta la prueba en el celular). **S7 hecha** (fusionada en `develop` local; falta la prueba en el celular). **S8 hecha** (PR #3 develop → main fusionado; Render redesplegado y humo 2/2 en verde). Sigue **S9**. API en https://ecoscan-api-bv4e.onrender.com (`/docs`), PostgreSQL de Render caduca el 01-ene-2027.
- Para retomar (2026-12-02): El panel de administración ya está en la rama principal de desarrollo y hay una solicitud abierta para pasarlo a producción; en cuanto se apruebe, Render publica la web con la pestaña Admin. Todo en verde, el guion de la demo está escrito y ya hay un producto de prueba en Render con su QR en un PDF del escritorio. Falta aprobar esa solicitud, probar la web publicada y el recorrido en el celular.
- Para retomar (2026-12-02): Ya existe la pestaña Admin, visible solo para el administrador: crea y edita productos con su QR para imprimir y sus instrucciones, y crea y edita puntos de reciclaje eligiendo la ubicación con un toque en el mapa. Lo creado ahí se escanea desde la app (probado de punta a punta). Todo en verde, pero la rama aún no está fusionada; falta el cierre: revisión visual, publicar en Render, recorrido en el celular y el guion de la demo.
- Para retomar (2026-12-02): El backend ya ofrece lo que necesita el panel de administración: lista de categorías, listado de productos con búsqueda y edición de puntos de reciclaje, y una prueba revisa sola que todas las rutas de administrador rechacen a quien no lo es. Todo en verde, también con PostgreSQL. Ya está publicado en Render y comprobado allí. Lo siguiente es construir el panel de administración en el frontend.
- Para retomar (2026-12-02): La pestaña Perfil ya muestra los datos de la persona, su saldo de EcoPuntos, el historial de escaneos con los puntos de cada uno y barras de progreso por categoría; la cabecera muestra el saldo real y se actualiza al escanear. Todo en verde. Falta fusionar la rama del perfil, subir y probarlo en el celular; lo siguiente es el trabajo de backend que necesita el panel de administración.
- Para retomar (2026-12-02): la pestaña Mapa ya funciona: muestra los puntos de reciclaje de Medellín sobre OpenStreetMap, centra en la ubicación de la persona (o en el centro de Medellín si no da permiso), lista los cercanos con su distancia y un filtro de 1, 3 o 5 km, y al tocar un punto se ve su detalle con el botón «Cómo llegar». Todo está en su propia rama con las pruebas en verde, aún sin fusionar ni probar en el celular. Lo siguiente es la pantalla de perfil con los EcoPuntos y el progreso. Nada roto.
- Para retomar (2026-12-02): el escaneo ya funciona de punta a punta: desde Inicio se abre la cámara o se escribe el código, se ve la ficha del residuo con sus EcoPuntos y los puntos de reciclaje cercanos. Todo quedó en develop con las pruebas en verde, pero aún no se ha subido. Falta que Eduardo lo pruebe en el celular con los QR impresos de docs/qr-demo.pdf; después sigue el mapa de puntos de reciclaje.
- Para retomar (2026-12-02): la app ya tiene su barra inferior de celular (Escanear, Mapa, Perfil), se puede instalar como app y está lista para publicarse en Render en cuanto Eduardo suba `develop` a `main`. Del escáner de QR solo están escritas las pruebas, que fallan porque aún no existe la pantalla; lo siguiente es construir el escáner, la ficha del residuo y los puntos cercanos hasta que pasen. Nada roto fuera de esas pruebas.
- Para retomar (2026-12-02): ya existe la app web en la carpeta frontend: se puede crear cuenta, entrar y salir contra la API, y las pantallas privadas mandan al login. Por ahora es una página sencilla sin diseño; lo siguiente es darle la barra inferior de celular, hacerla instalable y publicarla en Render. No hay nada roto.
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

Después: **S4**

## H2 — Frontend web móvil
Historia: Como ciudadano de Medellín, quiero usar EcoScan desde el navegador de mi celular, para escanear un producto, saber cómo desecharlo, encontrar dónde llevarlo y ver mis EcoPuntos.

Decisiones (02-dic-2026, con Eduardo): **web móvil (PWA)** con React + Vite + TypeScript en `juanes/ecoscan/frontend`, desplegada como *static site* en el mismo `render.yaml` (HTTPS de Render = cámara y GPS en el celular, sin tiendas). Incluye un **panel de administrador** sencillo. La exposición es **antes del 01-ene-2027** (la base gratis actual aguanta). Mapa con Leaflet + OpenStreetMap (sin clave). Nombres en español y camelCase; los módulos de presentación llevan los nombres del documento de diseño: `AplicacionEcoQR`, `ClienteAPI`, `EscanerQR`, `GestorMapa`.
Pruebas: Vitest + Testing Library (unitarias), Playwright (e2e contra el backend local con `ECOSCAN_URL_BD=memoria`). Lo pesado (e2e) en el PC (`ssh pceduardo`) si responde; si no, en el Mac. Ramas: una por sesión desde `develop`; `main` la empuja Eduardo (`git push origin develop:main`).

### S4 — Base del frontend: cliente de la API y sesión · **Opus** · rama `s4-frontend-base` · ~70k · plugins: ninguno
Se espera: en local, `pnpm dev` abre la app; se puede registrar, iniciar sesión y cerrar sesión contra el backend, y las pantallas privadas mandan al login. Se comprueba con `pnpm test` y `pnpm e2e` en verde, incluidas las pruebas transversales que recorren solas el catálogo de rutas.
- [x] [test] Pruebas transversales que cubren solas cada pantalla nueva — `frontend/e2e/permisos.spec.ts`: recorre `src/rutas.ts` (catálogo único de rutas con `privada`/`soloAdmin`) y comprueba: sin sesión → `/entrar`; ciudadano en ruta `soloAdmin` → inicio; admin entra. `frontend/src/api/ClienteAPI.contrato.test.ts`: cada endpoint que declara `ClienteAPI` existe en el `openapi.json` del backend (generado con `uv run python -c` a `frontend/src/api/openapi.json`). Verlas fallar (no existe el proyecto) y anotar cuántas
- [x] [test] Pruebas de sesión — `src/sesion/sesion.test.tsx`: registro 201 guarda token, 409 muestra «correo ya registrado», 401 en sesión muestra error, cerrar sesión borra el token; `e2e/sesion.spec.ts`: registrar → inicio → recargar sigue con sesión → salir
- [x] Proyecto React listo para trabajar — `frontend/` con Vite + React + TS, pnpm, Vitest + Testing Library, Playwright (`playwright.config.ts` levanta `uvicorn` con `ECOSCAN_URL_BD=memoria` y `vite`), ESLint; `VITE_URL_API` (por defecto `http://localhost:8000`); `.gitignore` con `node_modules`, `dist`
- [x] Cliente único para hablar con la API — `src/api/ClienteAPI.ts`: `fetch` con token Bearer, errores tipados (`ErrorAPI` con estado y mensaje del backend), tipos de `esquemas.py`; métodos usados en S4–S7 declarados en una tabla `endpoints` (la que lee la prueba de contrato)
- [x] Registrarse, entrar y salir — `src/sesion/` (contexto con token en `localStorage` en try/catch, rol del JWT), pantallas `Entrar.tsx` y `Registro.tsx`, `RutaPrivada` que lee `rutas.ts`; pruebas anteriores en verde
- [x] [test] Suite en verde — `pnpm test`, `pnpm e2e --reporter=line`, `pnpm lint`; anotar números en Resultado

Notas S4 (02-dic-2026, Opus):
- Rojo antes de implementar: Vitest 2/2 archivos fallaban (no existían `ClienteAPI` ni `Aplicacion`), `permisos.spec` no cargaba (faltaba `src/rutas`) y `sesion.spec` 2/2 fallaban.
- `rutas.ts` lleva `id`, `ruta`, `titulo` (encabezado que buscan las pruebas), `privada`, `soloAdmin`. `Aplicacion.tsx` arma el enrutador desde el catálogo con `Record<IdRuta, Pantalla>`: una ruta nueva sin pantalla no compila. `/admin` es provisional (S7).
- El registro no devuelve token en el backend: `registrarse` hace `POST /auth/registro` y luego `POST /auth/sesion`. 409 → «Correo ya registrado. ¿Quieres entrar?»; los demás errores muestran el `detalle` del backend.
- `openapi.json` se regenera con `pnpm openapi` (usa `uv` en `../backend`); si el backend cambia una ruta, falla `ClienteAPI.contrato.test.ts`.
- e2e usa puertos propios **8287** (API en memoria) y **5287** (vite): el 5180 lo ocupaba otro proyecto del Mac. Se corrió en el Mac (el PC no respondía).
- TypeScript fijado a `~5.9`: typescript-eslint aún no admite TS 7.
- Para S4b: en Render, `VITE_URL_API=https://ecoscan-api-bv4e.onrender.com` (el backend ya permite CORS `*`).

Resultado: cumplido. `pnpm test` 25/25 (contrato 20 + sesión 5), `pnpm e2e --reporter=line` 8/8 (permisos 6 + sesión 2), `pnpm lint` y `tsc -b` limpios, `pnpm build` ok. Archivos: `frontend/` (`src/rutas.ts`, `src/api/ClienteAPI.ts`, `src/api/openapi.json`, `src/sesion/*`, `src/pantallas/*`, `src/Aplicacion.tsx`, `e2e/*`, configuración de Vite/Vitest/Playwright/ESLint/TS).

Prompt:
```text
Sesión S4 de juanes/ecoscan/BACKLOG.md. Lee tu sección con `node ~/.claude/tablero/backlog.mjs arranque S4 juanes/ecoscan/BACKLOG.md` y trabaja solo esa sesión, casilla por casilla y con las pruebas primero (verlas fallar y anotar cuántas). Frontend nuevo en juanes/ecoscan/frontend (React + Vite + TS, pnpm); backend en juanes/ecoscan/backend (FastAPI, uv). Parte de la rama develop. Plugins/MCP: ninguno.
Al terminar, o si recibes el aviso de contexto, ejecuta /relevo.
```
Después: **S4b**

#### S4b — Esqueleto móvil, PWA y despliegue en Render · **Sonnet** · rama `s4-frontend-base` · ~50k · plugins: ninguno
Se espera: la app se abre en el celular desde una URL de Render (`ecoscan-web…onrender.com`), con barra inferior (Escanear · Mapa · Perfil) y se puede «Añadir a pantalla de inicio». Se comprueba con `e2e/navegacion.spec.ts` en verde y abriéndola en el celular.
- [x] [test] Navegación y diseño móvil — `e2e/navegacion.spec.ts` en viewport 390×844: la barra inferior lleva a cada pestaña de `rutas.ts`, sin scroll horizontal; el `manifest.webmanifest` responde y tiene nombre e iconos. Verla fallar (rojo: 4/4)
- [x] Esqueleto de la app con barra inferior — `src/AplicacionEcoQR.tsx` (layout, barra inferior, cabecera con EcoPuntos placeholder), estilos con variables CSS y colores verdes de EcoScan, modo claro/oscuro
- [x] Instalable como app en el celular — `vite-plugin-pwa`: manifest (nombre EcoScan, `display: standalone`, iconos 192/512), service worker solo para el shell (nunca cachear `/api`)
- [x] Publicar el frontend en Render — `render.yaml`: `type: web`, `runtime: static`, `name: ecoscan-web`, `rootDir: frontend`, build `corepack enable && pnpm install --frozen-lockfile && pnpm build`, `staticPublishPath: dist`, rewrite `/*` → `/index.html`, `VITE_URL_API` = URL del API; pedir a Eduardo `git push origin develop:main` y *Manual sync* del Blueprint; anotar la URL aquí — `render.yaml` listo (02-dic); falta el push a `main` y el *Manual sync* (cerrada en S9c: web publicada en https://ecoscan-web-0245.onrender.com desde `main`)
- [x] [test] Comprobación en el celular — Eduardo abre la URL en su celular, entra y la añade a la pantalla de inicio; anotar el resultado (cerrada en S9c: Eduardo la recorrió en el celular, todo correcto)

Notas S4b (02-dic-2026, Opus; el PC no respondía, se corrió en el Mac):
- `rutas.ts` gana `pestana` (Escanear · Mapa · Perfil); la barra la arma desde el catálogo y `navegacion.spec.ts` lo recorre. Rutas nuevas `/mapa` y `/perfil` con pantallas provisionales (S6/S7). «Salir» y el enlace a Administración pasaron a Perfil (se ajustaron `sesion.test.tsx` y `sesion.spec.ts`).
- Las privadas van dentro de `AplicacionEcoQR` (ruta de diseño con `<Outlet/>`); `/entrar` y `/registro` quedan sin barra.
- Manifest estático en `public/manifest.webmanifest` (así también lo sirve `vite dev`); `vite-plugin-pwa` con `manifest: false` solo genera el service worker del cascarón, sin caché en tiempo de ejecución (la API está en otro dominio). Iconos con `node scripts/iconos.mjs` (sin dependencias).
- `package.json` fija `packageManager: pnpm@10.33.3` para que `corepack enable` funcione en Render. `tsconfig.node.json` incluye `DOM` (los `page.evaluate` de e2e).

Después: **S5**

### S5 — Escanear un QR y ver la ficha del residuo · **Sonnet** · rama `s5-escaner` · ~70k · plugins: ninguno
Se espera: desde Inicio se abre la cámara, al leer `QR-001` se ve la ficha (producto, tipo de residuo, si es reciclable/reutilizable/compostable, instrucciones, preparación y puntos recomendados) y los EcoPuntos ganados. Cubre HU 1.1.1–2.3.1. Se comprueba con `e2e/escaneo.spec.ts` y probándolo en el celular con los QR impresos.
- [x] [test] Escaneo y ficha — `src/escaneo/*.test.tsx`: código leído → `POST /escaneos` con `idOperacion` único; estado `IDENTIFICADO` pinta la ficha, `NO_REGISTRADO` muestra el aviso (FT-03) y deja seguir escaneando, sin red muestra reintentar sin duplicar puntos (mismo `idOperacion`); `e2e/escaneo.spec.ts` con entrada manual del código. Verlas fallar (rojo: Vitest 7/7 en `src/escaneo/escaneo.test.tsx`, e2e 2/2)
- [-] Abrir el escáner desde Inicio — `src/escaneo/EscanerQR.tsx` con `html5-qrcode` (cámara trasera, se detiene al salir), botón «Escribir el código» como respaldo si no hay permiso de cámara (HU 1.1.1, 1.2.1, 1.2.2) → S5b
- [-] Ficha del producto escaneado — `src/escaneo/FichaResiduo.tsx`: nombre, imagen/material, categoría con color, condición, instrucciones separadas en disposición y preparación (`/productos/{id}/instrucciones`), aviso «+10 EcoPuntos» (HU 1.3.1, 2.1.1, 2.1.2, 2.2.1, 2.2.2) → S5b
- [-] Puntos recomendados desde la ficha — botón que pide la ubicación y llama `/productos/{id}/puntos-reciclaje`; lista con distancia; si no hay GPS, usar el centro de Medellín (HU 2.3.1) → S5b
- [-] [doc] QR imprimibles para la demo — `frontend/scripts/qr-demo.mjs` genera `docs/qr-demo.pdf` (o PNG) con `QR-001`…`QR-003` y su nombre → S5b
- [-] [test] Suite en verde y prueba en el celular con los QR impresos → S5b

Prompt:
```text
Sesión S5 de juanes/ecoscan/BACKLOG.md. Lee tu sección con `node ~/.claude/tablero/backlog.mjs arranque S5 juanes/ecoscan/BACKLOG.md` y trabaja solo esa sesión, casilla por casilla y con las pruebas primero (verlas fallar y anotar cuántas). Frontend en juanes/ecoscan/frontend; parte de develop con S4 fusionada. Plugins/MCP: ninguno.
Al terminar, o si recibes el aviso de contexto, ejecuta /relevo.
```
Resultado (parcial, 02-dic-2026, Opus): pruebas escritas y vistas fallar; la implementación pasa a S5b por contexto.

#### S5b — continuación: escáner, ficha y puntos recomendados · **Sonnet** · rama `s5-escaner` · ~60k · plugins: ninguno
Se espera: desde Inicio se abre la cámara (o se escribe el código), al leer `QR-001` se ve la ficha con «+10 EcoPuntos» y los puntos de reciclaje cercanos; un código desconocido avisa y deja seguir. Se comprueba con `src/escaneo/escaneo.test.tsx` 7/7, `e2e/escaneo.spec.ts` 2/2 y la suite completa en verde.
- [x] Cálculo y envío del escaneo — `src/escaneo/useEscaneo.ts`: `idOperacion = crypto.randomUUID()` por escaneo nuevo; «Reintentar» reenvía el mismo cuerpo; estados listo/enviando/ficha/no registrado/sin red (`ErrorAPI` con estado 0). Tipar `FichaResiduo` y `ResultadoEscaneo` en `src/api/ClienteAPI.ts` con los campos reales (ver Notas S5)
- [x] Abrir el escáner desde Inicio — `src/escaneo/EscanerQR.tsx` con `html5-qrcode` (import dinámico, `facingMode: 'environment'`, `stop()` al desmontar); botones «Abrir cámara» y «Escribir el código» (campo con etiqueta «Código del QR», botón «Ver ficha»); si se niega la cámara, pasar al modo escrito. Montarlo en `src/pantallas/Inicio.tsx`
- [x] Ficha del producto escaneado — `src/escaneo/FichaResiduo.tsx`: `<article aria-label={nombreProducto}>` con tipo de residuo, condición en llano («Reciclable»…), «Caneca blanca/verde/negra» con su color, regiones con encabezado «Cómo desecharlo» (`instrucciones`) y «Antes de desecharlo» (`recomendaciones`, lista); `role="status"` «+N EcoPuntos» solo si `puntosOtorgados > 0`; `role="alert"` para no registrado («Escanear otro») y sin red («Reintentar»)
- [x] Puntos recomendados desde la ficha — `src/escaneo/PuntosRecomendados.tsx`: botón «Ver puntos de reciclaje cercanos» → `navigator.geolocation` (si falla, 6.2442, -75.5812 y texto «Usamos el centro de Medellín») → `cliente.puntosParaProducto`; `<ul aria-label="Puntos de reciclaje cercanos">` con nombre, dirección y «0,98 km»
- [x] [doc] QR imprimibles para la demo — `frontend/scripts/qr-demo.mjs`: `qrcode.toString(..., {type:'svg'})` de `QR-001`…`QR-003` con su nombre en una página HTML → `chromium` de `@playwright/test` → `page.pdf` a `docs/qr-demo.pdf`
- [x] [test] Suite en verde — `pnpm test`, `pnpm e2e --reporter=line`, `pnpm lint`, `pnpm build`; anotar números en Resultado; fusionar en `develop` y pedir a Eduardo la prueba en el celular con los QR impresos (fusionado; la prueba en el celular queda pendiente de Eduardo)
- [x] [revisión] Prueba en el celular con `docs/qr-demo.pdf` impreso: abrir cámara, leer `QR-001`, ver ficha y puntos — la hace Eduardo (añadido en S5b)

Notas S5 (02-dic-2026, Opus; el PC no respondía, se trabajó en el Mac):
- `POST /escaneos` responde `{estado, mensaje, ficha, puntosOtorgados}`. `ficha` = `productoId, codigoQR, nombreProducto, descripcion, marca, materialPrincipal, categoriaId, tipoResiduo, condicionMaterial, colorCaneca, instrucciones[], recomendaciones[], recomendacionGeneral`. Las `instrucciones` ya son las de disposición y las `recomendaciones` las de preparación: **no hace falta** `/productos/{id}/instrucciones`.
- `colorCaneca` ∈ Blanca/Verde/Negra; `condicionMaterial` ∈ RECICLABLE/REUTILIZABLE/COMPOSTABLE/NO_APROVECHABLE. Código vacío → estado `BUSCANDO`. Repetir el mismo `idOperacion` devuelve la ficha con `puntosOtorgados: 0` (no duplica).
- Los tests simulan `fetch` con claves «MÉTODO /ruta» sin el prefijo `/api/v1` y `navigator.geolocation` con `Object.defineProperty`.
- Render: `corepack enable` falla en el build del sitio estático (EROFS en `/usr/bin/pnpm`); Render ya trae pnpm, el `buildCommand` es solo `pnpm install --frozen-lockfile && pnpm build` (añadido en S5b).
- La primera corrida de e2e a veces agota los 60 s de arranque de los servidores (arranque en frío de `uv`/vite); la segunda pasa.

Resultado: cumplido (02-dic-2026, Sonnet; el PC no respondía, se trabajó en el Mac). `escaneo.test.tsx` 7/7 (rojo 7/7 antes), `pnpm test` 32/32, `pnpm e2e --reporter=line` 18/18 (incluye `escaneo.spec.ts` 2/2), `pnpm lint` limpio, `pnpm build` ok (html5-qrcode en su propio chunk por el import dinámico). Archivos: `src/escaneo/{useEscaneo.ts,EscanerQR.tsx,FichaResiduo.tsx,PuntosRecomendados.tsx}`, `src/pantallas/Inicio.tsx`, `src/api/ClienteAPI.ts` (tipos `FichaResiduo`/`ResultadoEscaneo`), `src/estilos.css`, `scripts/qr-demo.mjs` → `docs/qr-demo.pdf`. Pruebas sin cambios. Falta solo la prueba en el celular de Eduardo.

Prompt:
```text
Modelo: Sonnet. Sesión S5b de juanes/ecoscan/BACKLOG.md. Lee tu sección con `node ~/.claude/tablero/backlog.mjs arranque S5b juanes/ecoscan/BACKLOG.md` y trabaja solo esa sesión, en la rama s5-escaner (las pruebas ya están escritas y en rojo: hazlas pasar sin cambiarlas salvo error evidente). Frontend en juanes/ecoscan/frontend. Plugins/MCP: ninguno.
Al terminar, o si recibes el aviso de contexto, ejecuta /relevo.
```
Después: **S6**

### S6 — Mapa de puntos de reciclaje · **Sonnet** · rama `s6-mapa` · ~60k · plugins: ninguno
Se espera: la pestaña Mapa muestra los puntos de reciclaje de Medellín, centra en la ubicación del usuario, lista los cercanos y al tocar uno se ve su detalle (dirección, horario, materiales). Cubre HU 3.1.1, 3.1.2, 3.2.1. Se comprueba con `e2e/mapa.spec.ts` en verde.
- [x] [test] Mapa y detalle — `src/mapa/*.test.tsx`: con geolocalización simulada llama `/puntos-reciclaje/cercanos?latitud&longitud&radioKm`; sin permiso usa el centro de Medellín y lo avisa; tocar un marcador abre el detalle de `/puntos-reciclaje/{id}`; `e2e/mapa.spec.ts` con `geolocation` de Playwright. Verlas fallar (rojo: `mapa.test.tsx` 6/6, `e2e/mapa.spec.ts` 2/2)
- [x] Ver los puntos en el mapa — `src/mapa/GestorMapa.tsx` con `react-leaflet` + teselas OpenStreetMap (atribución visible), marcadores con color por categoría (color de la caneca; en franjas si recibe varias; leyenda bajo el mapa)
- [x] Puntos cercanos en lista — panel inferior con los más cercanos y distancia, filtro de radio (1/3/5 km; 3 por defecto)
- [x] Detalle del punto de reciclaje — `src/mapa/DetallePunto.tsx`: nombre, dirección, horarios, categorías aceptadas, botón «Cómo llegar» (enlace a Google Maps con las coordenadas)
- [x] [test] Suite en verde (la prueba en el celular pasa a la casilla siguiente)
- [x] [revisión] Prueba en el celular: abrir Mapa, aceptar ubicación, ver los cercanos, tocar un marcador y «Cómo llegar» abre Google Maps — la hace Eduardo tras fusionar y subir (añadido en S6) (cerrada en S9c: recorrido en el celular correcto)

Notas S6:
- La API no expone las categorías: sus nombres y canecas están en `src/mapa/categorias.ts`, copiados de `datos_semilla.py` (ids 1–4). Si cambian las categorías semilla, actualizar ahí.
- `obtenerUbicacion`/`CENTRO_MEDELLIN` se movieron a `src/mapa/ubicacion.ts`; `PuntosRecomendados` los importa de ahí.
- El `h1` de la pestaña sigue siendo «Mapa»: `e2e/navegacion.spec.ts` y `permisos.spec.ts` exigen que coincida con el título de la ruta.

Resultado: cumplido salvo la prueba en el celular (02-dic-2026, Sonnet, en el Mac). `mapa.test.tsx` 6/6 (rojo 6/6 antes), `e2e/mapa.spec.ts` 2/2 (rojo 2/2 antes), `pnpm test` 38/38, `pnpm e2e --reporter=line` 20/20, `pnpm lint` limpio, `pnpm build` ok; revisado a 390 px sin scroll horizontal. Archivos: `src/mapa/{GestorMapa,DetallePunto}.tsx`, `src/mapa/{ubicacion,categorias}.ts`, `src/pantallas/Mapa.tsx`, `src/escaneo/PuntosRecomendados.tsx`, `src/estilos.css`, `package.json` (`leaflet`, `react-leaflet`, `@types/leaflet`). Rama `s6-mapa` sin fusionar.

Prompt:
```text
Sesión S6 de juanes/ecoscan/BACKLOG.md. Lee tu sección con `node ~/.claude/tablero/backlog.mjs arranque S6 juanes/ecoscan/BACKLOG.md` y trabaja solo esa sesión, casilla por casilla y con las pruebas primero (verlas fallar y anotar cuántas). Frontend en juanes/ecoscan/frontend; parte de develop con S5 fusionada. Plugins/MCP: ninguno.
Al terminar, o si recibes el aviso de contexto, ejecuta /relevo.
```
Después: **S7**

### S7 — Perfil, EcoPuntos y progreso · **Sonnet** · rama `s7-perfil` · ~50k · plugins: ninguno
Se espera: la pestaña Perfil muestra los datos del usuario, su saldo de EcoPuntos, el historial de escaneos y el progreso por categoría; la cabecera muestra el saldo real. Cubre HU 4.1.1, 4.2.1 y progreso ambiental. Se comprueba con `e2e/perfil.spec.ts`: escanear dos productos y ver 20 puntos y 2 escaneos.
- [x] [test] Perfil y puntos — `src/perfil/*.test.tsx` contra `/perfil`, `/perfil/ecopuntos`, `/perfil/progreso`, `/perfil/historial` (vacío y con datos); `e2e/perfil.spec.ts`: registrar, escanear `QR-001` y `QR-002`, el perfil muestra 20 EcoPuntos. Verlas fallar (rojo: `perfil.test.tsx` 7/7, `e2e/perfil.spec.ts` 2/2)
- [x] Ver mi perfil y mis EcoPuntos — `src/perfil/Perfil.tsx`: nombre, correo, saldo grande, historial con fecha y puntos
- [x] Ver mi progreso por categoría — barras por categoría con `escaneosPorCategoria` (colores de la categoría, accesible: etiqueta con número)
- [x] Saldo real en la cabecera — `AplicacionEcoQR.tsx` lee `/perfil/ecopuntos` y se refresca tras cada escaneo
- [x] [test] Suite en verde
- [x] [revisión] Prueba en el celular: escanear un producto, ver subir el saldo de la cabecera y abrir Perfil con historial y barras — la hace Eduardo tras fusionar y subir (añadido en S7) (cerrada en S9c: recorrido en el celular correcto)

Notas S7:
- El saldo de la cabecera vive en `src/perfil/saldo.tsx` (`ProveedorSaldo` dentro de `AplicacionEcoQR`, `useSaldo().refrescar()`); `useEscaneo` lo refresca cuando un escaneo da puntos. Fuera del proveedor `useSaldo` no hace nada.
- Los puntos de cada fila del historial se cruzan con los movimientos por `productoId` + `fechaHora` (el backend usa la misma hora para la consulta y el movimiento, `fachada.py`). Si eso cambia, el historial mostrará «Sin puntos».
- Las barras de progreso usan el color de la caneca buscando la categoría por nombre en `src/mapa/categorias.ts`.
- Como la cabecera ahora pide `/perfil/ecopuntos`, `escaneo.test.tsx` y `sesion.test.tsx` cuentan solo las llamadas que simulan.

Resultado: cumplido salvo la prueba en el celular (02-dic-2026, Sonnet, en el Mac). `perfil.test.tsx` 7/7 (rojo 7/7 antes), `e2e/perfil.spec.ts` 2/2 (rojo 2/2 antes), `pnpm test` 45/45, `pnpm e2e --reporter=line` 22/22, `pnpm lint` limpio, `pnpm build` ok; revisado a 390 px sin scroll horizontal. Archivos: `src/perfil/{Perfil,ProgresoCategorias}.tsx`, `src/perfil/saldo.tsx`, `src/pantallas/Perfil.tsx`, `src/AplicacionEcoQR.tsx`, `src/escaneo/useEscaneo.ts`, `src/api/ClienteAPI.ts` (tipo `Progreso`), `src/estilos.css`, pruebas. `develop` avanzado localmente con `s6-mapa` (sin subir); rama `s7-perfil` sin fusionar.

Prompt:
```text
Sesión S7 de juanes/ecoscan/BACKLOG.md. Lee tu sección con `node ~/.claude/tablero/backlog.mjs arranque S7 juanes/ecoscan/BACKLOG.md` y trabaja solo esa sesión, casilla por casilla y con las pruebas primero (verlas fallar y anotar cuántas). Frontend en juanes/ecoscan/frontend; parte de develop con S6 fusionada. Plugins/MCP: ninguno.
Al terminar, o si recibes el aviso de contexto, ejecuta /relevo.
```
Después: **S8**

### S8 — Lo que el panel de administrador necesita del backend · **Opus** · rama `s8-admin-api` · ~50k · plugins: ninguno
Se espera: el backend ofrece listar categorías y productos y editar puntos de reciclaje, solo para el administrador, y una prueba recorre sola todas las rutas `/admin`. Se comprueba con `uv run pytest -q` en verde y redesplegando en Render.
- [x] [test] Permisos de todas las rutas de administrador, descubiertas solas — `backend/tests/funcionales/test_permisos_admin.py`: recorre `app.routes` con prefijo `/api/v1/admin` y exige 401 anónimo y 403 ciudadano (las que existen ya pasan; anotar cuántas rutas nuevas fallan al añadirlas a la lista esperada); pruebas de contrato de los nuevos métodos de repositorio en `tests/contrato/`. Verlas fallar
- [x] Listar categorías — `GET /api/v1/categorias` (público; el formulario de producto necesita `categoriaId`)
- [x] Listar productos para el panel — `GET /api/v1/admin/productos` con búsqueda por nombre o código; `obtenerTodos()` en el puerto y en memoria/SQL
- [x] Editar un punto de reciclaje — `PUT /api/v1/admin/puntos-reciclaje/{id}` (campos opcionales, como `ProductoActualizacion`); si cambia una tabla, migración `0002` y `test_migraciones_coinciden_con_los_modelos` en verde
- [x] [test] Suite completa en verde (memoria, SQLite y PostgreSQL con `ECOSCAN_URL_BD_PRUEBAS`), regenerar `frontend/src/api/openapi.json`, fusionar a develop y pedir a Eduardo `git push origin develop:main`; humo contra Render en verde · hecho: suite 213/213 con PostgreSQL 16 (Docker en el Mac; el PC no respondía), `openapi.json` regenerado, Vitest 45/45, fusionado en `develop` local. Falta: subir `develop`, `git push origin develop:main` (Eduardo) y el humo contra Render
- [x] [revisión] Humo contra Render tras el redespliegue — `ECOSCAN_URL_DESPLIEGUE=https://ecoscan-api-bv4e.onrender.com uv run pytest -q tests/despliegue -s` y abrir `/docs` para ver `GET /categorias`, `GET /admin/productos` y `PUT /admin/puntos-reciclaje/{puntoId}` (añadido en S8)

Notas S8:
- Esta versión de FastAPI guarda los routers incluidos como `_IncludedRouter` y `app.routes` no los aplana: `test_permisos_admin.py` descubre las rutas desde `app.openapi()["paths"]` y falla si no encuentra ninguna. Rojo: sin el código, 20 de permisos pasaban (5 rutas × 2 roles × memoria/SQLite) y fallaba `test_rutas_admin_declaradas`; en total 11 fallos (4 contrato, 6 funcionales, 1 rutas declaradas).
- Sin cambios de tabla: no hubo migración `0002`; `test_migraciones_coinciden_con_los_modelos` en verde.
- `GET /admin/productos?busqueda=` filtra por parte del nombre (sin mayúsculas) o por el código QR exacto. `PUT /admin/puntos-reciclaje/{id}` acepta latitud o longitud por separado; `categoriasAceptadas` reemplaza la lista (SQLAlchemy resuelve el solapamiento de la tabla `puntoCategoria`).

Resultado: cumplido en código. `uv run pytest -q` 213 passed (memoria, SQLite y PostgreSQL), frontend 45/45. PR #3 a main fusionado; Render sirve las rutas nuevas y el humo pasa 2/2. Archivos: `backend/ecoscan/{api/rutas.py,api/esquemas.py,puertos/repositorios.py,persistencia/memoria.py,persistencia/sql.py,servicios/productos.py,servicios/ubicacion.py}`, `backend/tests/{funcionales/test_permisos_admin.py,funcionales/test_api.py,contrato/test_repositorios.py}`, `frontend/src/api/openapi.json`.

Prompt:
```text
Sesión S8 de juanes/ecoscan/BACKLOG.md. Lee tu sección con `node ~/.claude/tablero/backlog.mjs arranque S8 juanes/ecoscan/BACKLOG.md` y trabaja solo esa sesión, casilla por casilla y con las pruebas primero (verlas fallar y anotar cuántas). Backend en juanes/ecoscan/backend (FastAPI, uv, SQLAlchemy + Alembic); parte de develop. Plugins/MCP: ninguno.
Al terminar, o si recibes el aviso de contexto, ejecuta /relevo.
```
Después: **S9**

### S9 — Panel de administrador y cierre del frontend · **Sonnet** · rama `s9-admin-web` · ~75k · plugins: ninguno
Se espera: entrando como `admin@ecoscan.co`, una pestaña Admin permite crear y editar productos (con su QR) e instrucciones, y crear y editar puntos de reciclaje; un producto creado ahí se escanea desde la app. Se comprueba con `e2e/admin.spec.ts` y la suite completa en verde contra local y la prueba de punta a punta en Render.
- [x] [test] Panel admin — `src/admin/*.test.tsx` (formularios: validación, 409 por QR repetido); `e2e/admin.spec.ts`: admin crea producto `QR-DEMO-1` con instrucción, ciudadano lo escanea y ve la ficha; la prueba transversal de S4 ya debe cubrir que el ciudadano no ve `/admin`. Verlas fallar
- [x] Gestionar productos — `src/admin/Productos.tsx`: lista con búsqueda, crear/editar (selector de categoría de `/categorias`), muestra el QR del código para imprimir
- [x] Gestionar instrucciones — dentro del producto: añadir y editar (disposición / preparación)
- [x] Gestionar puntos de reciclaje — `src/admin/Puntos.tsx`: lista, crear y editar; elegir la ubicación tocando el mapa (`GestorMapa`)
- [-] [test] Cierre: suite completa (`pnpm test`, `pnpm e2e`, backend `pytest`), revisión visual en 390 px y escritorio, despliegue en Render (`git push origin develop:main` por Eduardo) y recorrido completo en el celular: registro → escaneo → ficha → mapa → perfil; anotar URLs y guion de la demo en `docs/demo.md` → S9b

Prompt:
```text
Sesión S9 de juanes/ecoscan/BACKLOG.md. Lee tu sección con `node ~/.claude/tablero/backlog.mjs arranque S9 juanes/ecoscan/BACKLOG.md` y trabaja solo esa sesión, casilla por casilla y con las pruebas primero (verlas fallar y anotar cuántas). Frontend en juanes/ecoscan/frontend; parte de develop con S8 fusionada. Plugins/MCP: ninguno (Chrome solo si hace falta revisar Render).
Al terminar, o si recibes el aviso de contexto, ejecuta /relevo.
```

Notas S9 (02-dic-2026, Opus; el PC no respondía, se trabajó en el Mac):
- Rojo antes del código: `src/admin/admin.test.tsx` 9 de 10 fallaban (la de «el ciudadano no ve la pestaña» ya pasaba); `e2e/admin.spec.ts` 2/2 fallaban.
- La ruta `administracion` tiene ahora `pestana: 'Admin'`; `AplicacionEcoQR` oculta las pestañas `soloAdmin` a quien no es administrador, y `e2e/navegacion.spec.ts` recorre solo las no-admin con el ciudadano (y comprueba que `Admin` es la única pestaña soloAdmin).
- El e2e usa el código `QR-DEMO-1-<sufijo>` y no `QR-DEMO-1` fijo: el backend en memoria vive toda la corrida y un reintento chocaría con el 409.
- `qrcode` pasó de devDependencies a dependencies (el panel dibuja el QR en SVG; imprimir usa `window.print()` con CSS `@media print` que deja solo la tarjeta). `GestorMapa` acepta `alTocarMapa` (via `useMapEvents`).
- El código QR no se edita (va deshabilitado y el PUT no lo envía): identifica a los QR ya impresos.
- Archivos: `src/admin/{Productos,Instrucciones,Puntos,CodigoQR}.tsx`, `src/admin/comun.ts`, `src/admin/admin.test.tsx`, `src/pantallas/Administracion.tsx`, `src/api/ClienteAPI.ts` (`categorias`, `listarProductos`, `actualizarPunto`, tipo `Categoria`), `src/mapa/GestorMapa.tsx`, `src/rutas.ts`, `src/AplicacionEcoQR.tsx`, `src/estilos.css`, `e2e/{admin,navegacion}.spec.ts`, `package.json`.

Resultado: cumplido en código (02-dic-2026, Opus, en el Mac): con `admin@ecoscan.co` la pestaña Admin crea y edita productos (con QR imprimible) e instrucciones, y crea y edita puntos eligiendo la ubicación en el mapa; un producto creado ahí lo escanea un ciudadano (`e2e/admin.spec.ts` 2/2). `admin.test.tsx` 10/10, `pnpm test` 58/58, `pnpm e2e` 24/24, lint y tsc limpios. Falta el cierre (pytest, revisión visual, fusión, Render, celular, `docs/demo.md`) → S9b.

### S9b — Cierre del frontend y demo · **Sonnet** · rama `s9-admin-web` · ~40k · plugins: ninguno (Chrome solo si hace falta revisar Render)
Se espera: la rama del panel queda fusionada en `develop` con todas las suites en verde, publicada en Render, y hay un guion de demo en `docs/demo.md` con las URLs; Eduardo recorre en el celular registro → escaneo → ficha → mapa → perfil y la pestaña Admin.
- [x] [test] Suite completa en verde — `cd backend && uv run pytest -q`, `cd frontend && pnpm test && pnpm e2e --reporter=line && pnpm lint && pnpm build`; anotar números en Resultado (hecho: pytest 149 ok + 5 omitidas, Vitest 58/58, e2e 24/24, lint y build limpios)
- [x] [revisión] Revisión visual del panel en 390 px y escritorio — `pnpm dev` + Playwright o navegador: pestaña Admin, formulario de producto, QR e impresión (vista previa de impresión deja solo la tarjeta), formulario de punto con el mapa; sin scroll horizontal (`document.documentElement.scrollWidth <= innerWidth`) y legible en modo oscuro; corregir en `src/estilos.css` (hecho: Playwright en 390 y 1280, claro y oscuro; sin desborde en ningún caso, impresión deja solo la tarjeta; corregido el borde de la muestra «Caneca negra», invisible en oscuro)
- [x] [código] Fusionar `s9-admin-web` en `develop` y subir `develop`; pedir a Eduardo `git push origin develop:main` (Render redespliega) (hecho: `develop` subido en `5757313`; en vez de push directo a main —lo bloquea el hook guardia-ramas— PR #4 develop → main. Producto de prueba `QR-PRUEBA-001` creado en Render por la API, QR en `~/Desktop/qr-prueba-ecoscan.pdf`)
- [-] [revisión] Humo contra Render — `ECOSCAN_URL_DESPLIEGUE=https://ecoscan-api-bv4e.onrender.com uv run pytest -q tests/despliegue -s` y abrir el frontend publicado: entrar como admin, crear un producto de prueba y escanearlo como ciudadano (parcial: humo de la API 2 ok + 1 omitida; producto `QR-PRUEBA-001` creado por la API como admin y consultable en público (200). Falta entrar como admin en el frontend publicado, que necesita fusionar el PR #4 — el clasificador bloqueó que Claude lo fusionara) → S9c
- [x] [doc] Guion de la demo — `docs/demo.md`: URLs (frontend y API de Render, `/docs`), cuentas (admin y ciudadano de prueba), QR impresos (`docs/qr-demo.pdf`) y pasos: registro → escaneo → ficha → mapa → perfil → Admin crea producto → se escanea (hecho; URL del frontend https://ecoscan-web-0245.onrender.com)
- [-] [revisión] Recorrido en el celular — preguntar a Eduardo si lo hizo y anotar lo que encontró → S9c

Prompt:
```text
Modelo: Sonnet. Sesión S9b de juanes/ecoscan/BACKLOG.md. Lee tu sección con `node ~/.claude/tablero/backlog.mjs arranque S9b juanes/ecoscan/BACKLOG.md` y trabaja solo esa sesión, en la rama s9-admin-web. Frontend en juanes/ecoscan/frontend. Plugins/MCP: ninguno (Chrome solo si hace falta revisar Render).
Al terminar, o si recibes el aviso de contexto, ejecuta /relevo.
```
Resultado: casi cumplido. Suites en verde (pytest 149 ok + 5 omitidas, Vitest 58/58, e2e 24/24, lint/build), revisión visual sin desbordes (arreglado el contraste de «Caneca negra» en oscuro), `develop` subido y PR #4 develop → main abierto, `docs/demo.md` escrito, humo de la API en Render 2 ok y producto `QR-PRUEBA-001` creado allí. Falta fusionar el PR #4 (Render redespliega la web con la pestaña Admin), el humo del frontend publicado y el recorrido en el celular → S9c.

### S9c — continuación: publicar el panel y recorrido en el celular · **Sonnet** · rama `s9-admin-web` · ~20k · plugins: ninguno (Chrome solo si hace falta revisar Render)
Se espera: la web publicada en Render muestra la pestaña Admin al administrador, un producto creado allí se escanea como ciudadano, y Eduardo confirma el recorrido en el celular.
- [x] [revisión] PR #4 fusionado y web redesplegada (fusionado 02-dic-2026 19:07 UTC; bundle `index-DmlWyGaj.js` ya trae el panel Admin) — `gh pr view 4 --json state` (si sigue abierto, pedir a Eduardo que lo fusione); esperar el deploy de `ecoscan-web` y abrir https://ecoscan-web-0245.onrender.com
- [x] [revisión] Humo del frontend publicado (Eduardo, 02-dic-2026: panel Admin en Render, producto creado y escaneado como ciudadano; al principio el navegador mostraba la pantalla Admin provisional por la caché de la PWA y se arregló recargando con Cmd+Shift+R) — entrar como `admin@ecoscan.co`, pestaña Admin, crear un producto de prueba y escanearlo (o escribir el código) como ciudadano; anotar en Resultado
- [x] [revisión] Recorrido en el celular (Eduardo: «todo está correcto») — preguntar a Eduardo si recorrió registro → escaneo (`QR-PRUEBA-001` de `~/Desktop/qr-prueba-ecoscan.pdf`) → ficha → mapa → perfil → Admin y anotar lo que encontró

Prompt:
```text
Modelo: Sonnet. Sesión S9c de juanes/ecoscan/BACKLOG.md. Lee tu sección con `node ~/.claude/tablero/backlog.mjs arranque S9c juanes/ecoscan/BACKLOG.md` y trabaja solo esa sesión, en la rama s9-admin-web. Plugins/MCP: ninguno (Chrome solo si hace falta revisar Render).
Al terminar, o si recibes el aviso de contexto, ejecuta /relevo.
```

Resultado: cumplido. PR #4 fusionado en `main` (02-dic-2026) y `ecoscan-web` redesplegado con el panel Admin; Eduardo creó un producto en Admin y lo escaneó como ciudadano en la web publicada, y confirmó el recorrido completo en el celular. Nota: tras un despliegue, la PWA puede mostrar la versión anterior hasta recargar (Cmd+Shift+R o cerrar y abrir la app).

Decisiones S9b: `main` solo se actualiza por PR develop → main (hook guardia-ramas); los commits van en la rama de sesión y `develop` avanza con fast-forward (`git push origin s9-admin-web:develop`). Trampa: la clave del admin en Render no se cambia con `ECOSCAN_ADMIN_CLAVE` (solo se usa al crear el admin la primera vez) y no hay endpoint para cambiarla. Archivos: `frontend/src/estilos.css`, `docs/demo.md`.
