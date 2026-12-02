import os

import pytest
from fastapi.testclient import TestClient

from ecoscan.contenedor import Contenedor
from ecoscan.main import crearAplicacion


@pytest.fixture(params=["memoria", "sqlite"] + (["postgresql"] if os.getenv("ECOSCAN_URL_BD_PRUEBAS") else []))
def contenedor(request, tmp_path) -> Contenedor:
    """Cada prueba de la API corre con repositorios en memoria y con base de datos (SQLite temporal y,
    si se define ECOSCAN_URL_BD_PRUEBAS, PostgreSQL)."""
    if request.param == "postgresql":
        from tests.contrato.conftest import _vaciarPostgres
        _vaciarPostgres(os.environ["ECOSCAN_URL_BD_PRUEBAS"])
        url = os.environ["ECOSCAN_URL_BD_PRUEBAS"]
    else:
        url = "memoria" if request.param == "memoria" else f"sqlite:///{tmp_path / 'api.db'}"
    # Iteraciones bajas de PBKDF2 para que las pruebas sean rápidas
    return Contenedor.crear(iteracionesHash=1_000, claveJwt="clave-de-pruebas-suficientemente-larga-32b", urlBD=url)


@pytest.fixture
def cliente(contenedor: Contenedor) -> TestClient:
    return TestClient(crearAplicacion(contenedor))


def iniciarSesion(cliente: TestClient, correo: str, clave: str) -> dict:
    respuesta = cliente.post("/api/v1/auth/sesion", json={"correo": correo, "clave": clave})
    assert respuesta.status_code == 200, respuesta.text
    return {"Authorization": f"Bearer {respuesta.json()['token']}"}


@pytest.fixture
def cabecerasUsuario(cliente: TestClient) -> dict:
    respuesta = cliente.post(
        "/api/v1/auth/registro",
        json={"nombre": "Ana Pérez", "correo": "ana@correo.co", "clave": "ClaveSegura1"},
    )
    assert respuesta.status_code == 201, respuesta.text
    return iniciarSesion(cliente, "ana@correo.co", "ClaveSegura1")


@pytest.fixture
def cabecerasAdmin(cliente: TestClient) -> dict:
    return iniciarSesion(cliente, "admin@ecoscan.co", "Admin123*")
