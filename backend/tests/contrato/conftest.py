"""Fixtures del contrato: un juego de repositorios por implementación (memoria, SQLite y PostgreSQL opcional)."""
from __future__ import annotations

import os
from dataclasses import dataclass

import pytest

from ecoscan.puertos.repositorios import (
    ICategoriaRepository,
    IConsultaRepository,
    IHistorialPuntosRepository,
    IInstruccionRepository,
    IProductoRepository,
    IPuntoReciclajeRepository,
    IUsuarioRepository,
)


@dataclass
class Repositorios:
    usuarios: IUsuarioRepository
    categorias: ICategoriaRepository
    productos: IProductoRepository
    instrucciones: IInstruccionRepository
    consultas: IConsultaRepository
    historial: IHistorialPuntosRepository
    puntosReciclaje: IPuntoReciclajeRepository


URL_POSTGRES_PRUEBAS = os.getenv("ECOSCAN_URL_BD_PRUEBAS")
IMPLEMENTACIONES = ["memoria", "sqlite"] + (["postgresql"] if URL_POSTGRES_PRUEBAS else [])


def _repositoriosMemoria() -> Repositorios:
    from ecoscan.persistencia import memoria
    return Repositorios(memoria.RepositorioUsuario(), memoria.RepositorioCategoria(), memoria.RepositorioProducto(),
                        memoria.RepositorioInstruccion(), memoria.RepositorioConsulta(),
                        memoria.RepositorioHistorialPuntos(), memoria.RepositorioPuntoReciclaje())


def _repositoriosSQL(url: str) -> Repositorios:
    from ecoscan.persistencia import sql
    fabrica = sql.conectar(url)
    return Repositorios(sql.RepositorioUsuarioSQL(fabrica), sql.RepositorioCategoriaSQL(fabrica),
                        sql.RepositorioProductoSQL(fabrica), sql.RepositorioInstruccionSQL(fabrica),
                        sql.RepositorioConsultaSQL(fabrica), sql.RepositorioHistorialPuntosSQL(fabrica),
                        sql.RepositorioPuntoReciclajeSQL(fabrica))


def _vaciarPostgres(url: str) -> None:
    from sqlalchemy import create_engine, text

    from ecoscan.persistencia.sql import normalizarUrl
    motor = create_engine(normalizarUrl(url))
    with motor.begin() as conexion:
        conexion.execute(text("DROP SCHEMA public CASCADE; CREATE SCHEMA public"))
    motor.dispose()


@pytest.fixture(params=IMPLEMENTACIONES)
def implementacion(request) -> str:
    return request.param


@pytest.fixture
def urlBD(implementacion, tmp_path) -> str | None:
    if implementacion == "memoria":
        return None
    if implementacion == "sqlite":
        return f"sqlite:///{tmp_path / 'contrato.db'}"
    _vaciarPostgres(URL_POSTGRES_PRUEBAS)
    return URL_POSTGRES_PRUEBAS


@pytest.fixture
def repos(urlBD) -> Repositorios:
    if urlBD is None:
        return _repositoriosMemoria()
    from ecoscan.persistencia.sql import aplicarMigraciones
    aplicarMigraciones(urlBD)
    return _repositoriosSQL(urlBD)


@pytest.fixture
def reabrir(urlBD):
    """Simula un reinicio: repositorios nuevos sobre la misma base de datos."""
    if urlBD is None:
        pytest.skip("la memoria no sobrevive a un reinicio")
    return lambda: _repositoriosSQL(urlBD)
