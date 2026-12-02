"""Prueba de humo contra un despliegue real (Render). Se salta si no se define ECOSCAN_URL_DESPLIEGUE.

    ECOSCAN_URL_DESPLIEGUE=https://ecoscan-api.onrender.com uv run pytest -q tests/despliegue -s

Para comprobar que los datos sobreviven a un redespliegue, se vuelve a correr con
ECOSCAN_CORREO_HUMO=<correo que imprimió la corrida anterior>: ese usuario debe seguir iniciando sesión.
"""
import os
import uuid

import httpx
import pytest

URL = os.getenv("ECOSCAN_URL_DESPLIEGUE", "").rstrip("/")
CORREO_PREVIO = os.getenv("ECOSCAN_CORREO_HUMO")
CLAVE = "HumoDespliegue1"

pytestmark = pytest.mark.skipif(not URL, reason="Sin ECOSCAN_URL_DESPLIEGUE no hay despliegue que probar")


@pytest.fixture(scope="module")
def http():
    # Timeout largo: el servicio gratis de Render se duerme y el primer pedido tarda en despertarlo
    with httpx.Client(base_url=URL, timeout=90) as cliente:
        yield cliente


def _sesion(http, correo):
    r = http.post("/api/v1/auth/sesion", json={"correo": correo, "clave": CLAVE})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}


def test_salud_y_docs(http):
    assert http.get("/salud").json() == {"estado": "ok"}
    assert http.get("/docs").status_code == 200


def test_registro_sesion_y_escaneo(http):
    correo = f"humo-{uuid.uuid4().hex[:10]}@ecoscan.co"
    r = http.post("/api/v1/auth/registro", json={"nombre": "Prueba de humo", "correo": correo, "clave": CLAVE})
    assert r.status_code == 201, r.text
    print(f"\nUsuario de humo: {correo} (úsalo en ECOSCAN_CORREO_HUMO tras redesplegar)")

    r = http.post("/api/v1/escaneos", headers=_sesion(http, correo),
                  json={"codigoLeido": "QR-001", "idOperacion": str(uuid.uuid4())})
    assert r.status_code == 200, r.text
    assert r.json()["estado"] == "IDENTIFICADO"
    assert r.json()["ficha"]["nombreProducto"] == "Botella plástica PET"


@pytest.mark.skipif(not CORREO_PREVIO, reason="Sin ECOSCAN_CORREO_HUMO no hay usuario previo que buscar")
def test_usuario_previo_sigue_tras_redespliegue(http):
    _sesion(http, CORREO_PREVIO)
