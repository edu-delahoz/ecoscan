# Backlog EcoScan (proyecto de Juan Esteban Rivera, A&D2 UdeA)

Decisiones (01-dic-2026, con Eduardo): el curso no exige tecnologías; se elige lo más fácil de explicar y exponer.
Backend Python/FastAPI · SQLAlchemy con **SQLite en local** y **PostgreSQL en Render** (el mismo código) · despliegue en **Render**.

## S1 — Backend base · cerrada
- [x] [código] API REST según el documento de diseño — `juanes/ecoscan/backend`, repositorios en memoria detrás de `ecoscan/puertos/repositorios.py`
- [x] [prueba] UT-01..08, FT-02..09 y permisos por rol — 37/37 en verde (antes en rojo: no existía el paquete)

Resultado: API funcional con 20 rutas. Los datos viven en memoria y se pierden al reiniciar. Sin git.

## S2 — Base de datos · abierta (Opus)
Se espera: los datos sobreviven a un reinicio. En local se usa SQLite sin configurar nada y, con `ECOSCAN_URL_BD`, PostgreSQL. Se comprueba con la suite completa en verde contra los dos tipos de repositorio y registrando un usuario, reiniciando y viéndolo seguir ahí.

- [ ] [repo] Control de versiones — `git init` en `juanes/ecoscan`, `.gitignore` (`.venv`, `*.db`, `__pycache__`), commit inicial
- [ ] [prueba] Primero, pruebas de contrato de los repositorios, viéndolas fallar — `tests/contrato/test_repositorios.py` parametrizado (memoria / SQL sobre SQLite temporal): cada método de cada interfaz, unicidad de correo, código QR y (usuarioId, idOperacion); anotar cuántas fallan
- [ ] [código] Tablas y repositorios SQL — `ecoscan/persistencia/sql.py`: modelos SQLAlchemy 2 + un `Repositorio*SQL` por interfaz; restricciones únicas; ver el cambio de `ConsultaQR`/`MovimientoPuntos` a filas
- [ ] [código] Migraciones y datos de ejemplo — Alembic con migración inicial; la semilla solo se carga si la BD está vacía
- [ ] [código] Elegir el motor por variable de entorno — `contenedor.py` lee `ECOSCAN_URL_BD` (por defecto `sqlite:///ecoscan.db`); corregir `postgres://` → `postgresql+psycopg://`
- [ ] [prueba] Suite completa en verde y reinicio conservando datos — `uv run pytest -q`; arrancar, registrar, reiniciar y consultar

Prompt:
```
Proyecto EcoScan: lee juanes/ecoscan/BACKLOG.md y ejecuta la sesión S2 (base de datos) casilla por casilla, con las pruebas de contrato primero.
Backend en juanes/ecoscan/backend (FastAPI, uv). Decisión tomada: SQLAlchemy con SQLite en local y PostgreSQL en Render.
Al terminar, o si recibes el aviso de contexto, ejecuta /relevo.
```

Después: **S3**

## S3 — Despliegue en Render · por definir al cerrar S2 (Sonnet)
Se espera: la API responde en una URL pública de Render con `/docs` y con los datos en PostgreSQL de Render.

- [ ] [infra] Blueprint de Render — `render.yaml` (web service + PostgreSQL), comando `alembic upgrade head && uvicorn ecoscan.main:app --host 0.0.0.0 --port $PORT`, variables `ECOSCAN_CLAVE_JWT` y `ECOSCAN_ADMIN_CLAVE` como secretos
- [ ] [revisión] Avisar que el PostgreSQL gratis de Render caduca (comprobar plazo vigente) y que el servicio gratis se duerme tras inactividad
