"""Permisos de todas las rutas de administrador (S8).

Las rutas se descubren solas desde el esquema OpenAPI de la app (app.routes ya no aplana los routers
incluidos en esta versión de FastAPI): una ruta /admin nueva queda cubierta al nacer
(401 sin sesión, 403 para un ciudadano). RUTAS_ESPERADAS obliga a declararla a propósito.
"""
from __future__ import annotations

import re

import pytest

from ecoscan.contenedor import Contenedor
from ecoscan.main import crearAplicacion

PREFIJO = "/api/v1/admin"

RUTAS_ESPERADAS = {
    ("GET", "/api/v1/admin/productos"),
    ("POST", "/api/v1/admin/productos"),
    ("PUT", "/api/v1/admin/productos/{productoId}"),
    ("POST", "/api/v1/admin/productos/{productoId}/instrucciones"),
    ("PUT", "/api/v1/admin/instrucciones/{instruccionId}"),
    ("POST", "/api/v1/admin/puntos-reciclaje"),
    ("PUT", "/api/v1/admin/puntos-reciclaje/{puntoId}"),
}


def _rutasAdmin() -> list[tuple[str, str]]:
    app = crearAplicacion(Contenedor.crear(iteracionesHash=1_000, claveJwt="clave-de-pruebas-suficientemente-larga-32b"))
    return sorted((metodo.upper(), ruta) for ruta, operaciones in app.openapi()["paths"].items()
                  if ruta.startswith(PREFIJO) for metodo in operaciones)


RUTAS_ADMIN = _rutasAdmin()


def test_rutas_admin_declaradas():
    assert RUTAS_ADMIN, "no se descubrió ninguna ruta /admin: revisar _rutasAdmin"
    assert set(RUTAS_ADMIN) == RUTAS_ESPERADAS


@pytest.mark.parametrize("metodo,ruta", RUTAS_ADMIN, ids=[f"{m} {r}" for m, r in RUTAS_ADMIN])
@pytest.mark.parametrize("rol,esperado", [("anonimo", 401), ("ciudadano", 403)])
def test_ruta_admin_rechaza_a_quien_no_es_administrador(cliente, cabecerasUsuario, metodo, ruta, rol, esperado):
    cabeceras = {} if rol == "anonimo" else cabecerasUsuario
    r = cliente.request(metodo, re.sub(r"\{[^}]+\}", "1", ruta), headers=cabeceras, json={})
    assert r.status_code == esperado, r.text
