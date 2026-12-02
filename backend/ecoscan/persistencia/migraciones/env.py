"""Entorno de Alembic. Uso: `uv run alembic upgrade head` (aplica) o
`uv run alembic revision --autogenerate -m "..."` (crea una migración comparando con las tablas de sql.py).

La URL sale de ECOSCAN_URL_BD; desde código, aplicarMigraciones() la pasa en config.attributes["url"].
"""
from logging.config import fileConfig

from alembic import context
from sqlalchemy import create_engine, pool

from ecoscan.persistencia.sql import Base, normalizarUrl, urlDesdeEntorno

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name, disable_existing_loggers=False)

url = normalizarUrl(config.attributes.get("url") or urlDesdeEntorno())
# render_as_batch: SQLite no sabe alterar columnas; Alembic recrea la tabla. En PostgreSQL no cambia nada.
opciones = {"target_metadata": Base.metadata, "render_as_batch": True}

if context.is_offline_mode():
    context.configure(url=url, literal_binds=True, **opciones)
    with context.begin_transaction():
        context.run_migrations()
else:
    motor = create_engine(url, poolclass=pool.NullPool)
    with motor.connect() as conexion:
        context.configure(connection=conexion, **opciones)
        with context.begin_transaction():
            context.run_migrations()
