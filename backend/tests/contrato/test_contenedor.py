"""Contrato del contenedor con la base de datos: motor por variable de entorno y semilla idempotente."""
from __future__ import annotations

import pytest

from ecoscan.contenedor import Contenedor, URL_BD_POR_DEFECTO
from ecoscan.persistencia.sql import normalizarUrl


@pytest.mark.parametrize("entrada, esperada", [
    ("postgres://u:c@servidor:5432/ecoscan", "postgresql+psycopg://u:c@servidor:5432/ecoscan"),
    ("postgresql://u:c@servidor/ecoscan", "postgresql+psycopg://u:c@servidor/ecoscan"),
    ("postgresql+psycopg://u:c@servidor/ecoscan", "postgresql+psycopg://u:c@servidor/ecoscan"),
    ("sqlite:///ecoscan.db", "sqlite:///ecoscan.db"),
])
def test_normalizar_url_de_render(entrada, esperada):
    assert normalizarUrl(entrada) == esperada


def test_por_defecto_usa_sqlite_local():
    assert URL_BD_POR_DEFECTO == "sqlite:///ecoscan.db"


def _crear(url: str) -> Contenedor:
    return Contenedor.crear(iteracionesHash=1_000, claveJwt="clave-de-pruebas-suficientemente-larga-32b", urlBD=url)


def test_lee_la_url_de_la_variable_de_entorno(tmp_path, monkeypatch):
    archivo = tmp_path / "desde-entorno.db"
    monkeypatch.setenv("ECOSCAN_URL_BD", f"sqlite:///{archivo}")
    Contenedor.crear(iteracionesHash=1_000, claveJwt="clave-de-pruebas-suficientemente-larga-32b")
    assert archivo.exists()


def test_semilla_solo_si_la_base_esta_vacia(tmp_path):
    url = f"sqlite:///{tmp_path / 'semilla.db'}"
    _crear(url)
    segundo = _crear(url)  # reinicio: no debe duplicar catálogo ni administrador
    assert len(segundo.servicioProductos.repositorioCategorias.obtenerTodas()) == 4
    assert len(segundo.servicioUbicacion.repositorio.obtenerTodos()) == 3
    assert segundo.servicioAutenticacion.autenticar("admin@ecoscan.co", "Admin123*").esAdministrador()


def test_usuario_registrado_sigue_tras_reiniciar(tmp_path):
    url = f"sqlite:///{tmp_path / 'reinicio.db'}"
    _crear(url).servicioAutenticacion.registrarUsuario("Ana Pérez", "ana@correo.co", "ClaveSegura1")
    usuario = _crear(url).servicioAutenticacion.autenticar("ana@correo.co", "ClaveSegura1")
    assert usuario.nombre == "Ana Pérez"
