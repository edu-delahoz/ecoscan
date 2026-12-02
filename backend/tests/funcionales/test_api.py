"""Pruebas funcionales FT-02 a FT-09 (sección 7.4) contra la API REST y matriz de permisos por rol."""
import uuid

import pytest

API = "/api/v1"


def _escanear(cliente, cabeceras, codigo, idOperacion=None):
    return cliente.post(f"{API}/escaneos", headers=cabeceras,
                        json={"codigoLeido": codigo, "idOperacion": idOperacion or str(uuid.uuid4())})


def test_salud(cliente):
    assert cliente.get("/salud").json() == {"estado": "ok"}


# --- Autenticación ---

def test_registro_duplicado_y_credenciales_invalidas(cliente, cabecerasUsuario):
    repetido = cliente.post(f"{API}/auth/registro",
                            json={"nombre": "Ana", "correo": "ana@correo.co", "clave": "ClaveSegura1"})
    assert repetido.status_code == 409
    mala = cliente.post(f"{API}/auth/sesion", json={"correo": "ana@correo.co", "clave": "incorrecta"})
    assert mala.status_code == 401


def test_clave_debil_rechazada(cliente):
    r = cliente.post(f"{API}/auth/registro", json={"nombre": "B", "correo": "b@correo.co", "clave": "123"})
    assert r.status_code == 422


# --- FT-02 / FT-03 / FT-04: escaneo ---

def test_ft02_escanear_qr_registrado(cliente, cabecerasUsuario):
    r = _escanear(cliente, cabecerasUsuario, "QR-001")
    assert r.status_code == 200
    cuerpo = r.json()
    assert cuerpo["estado"] == "IDENTIFICADO"
    assert cuerpo["ficha"]["nombreProducto"] == "Botella plástica PET"
    assert cuerpo["puntosOtorgados"] == 10


def test_ft03_escanear_qr_no_registrado(cliente, cabecerasUsuario):
    cuerpo = _escanear(cliente, cabecerasUsuario, "QR-999").json()
    assert cuerpo["estado"] == "NO_REGISTRADO"
    assert cuerpo["ficha"] is None
    assert cuerpo["puntosOtorgados"] == 0
    assert "no está registrado" in cuerpo["mensaje"]


def test_ft04_sin_codigo_detectado_permite_reintentar(cliente, cabecerasUsuario):
    cuerpo = _escanear(cliente, cabecerasUsuario, "").json()
    assert cuerpo["estado"] == "BUSCANDO"
    assert cuerpo["ficha"] is None


def test_escaneo_requiere_sesion(cliente):
    assert _escanear(cliente, {}, "QR-001").status_code == 401


def test_reintento_misma_operacion_no_duplica_puntos(cliente, cabecerasUsuario):
    idOperacion = str(uuid.uuid4())
    assert _escanear(cliente, cabecerasUsuario, "QR-001", idOperacion).json()["puntosOtorgados"] == 10
    assert _escanear(cliente, cabecerasUsuario, "QR-001", idOperacion).json()["puntosOtorgados"] == 0
    assert cliente.get(f"{API}/perfil/ecopuntos", headers=cabecerasUsuario).json()["saldo"] == 10


# --- FT-05: clasificación e instrucciones ---

def test_ft05_ficha_con_clasificacion_e_instrucciones(cliente):
    r = cliente.get(f"{API}/productos/codigo/QR-001")
    assert r.status_code == 200
    ficha = r.json()
    assert ficha["tipoResiduo"] == "Aprovechables"
    assert ficha["condicionMaterial"] == "RECICLABLE"
    assert ficha["colorCaneca"] == "Blanca"
    assert ficha["instrucciones"] and ficha["recomendaciones"]
    assert ficha["recomendacionGeneral"]


def test_consultar_codigo_inexistente_404(cliente):
    assert cliente.get(f"{API}/productos/codigo/QR-999").status_code == 404


# --- FT-06 / FT-07: puntos de reciclaje ---

def test_ft06_puntos_recomendados_desde_producto(cliente):
    producto = cliente.get(f"{API}/productos/codigo/QR-001").json()
    r = cliente.get(f"{API}/productos/{producto['productoId']}/puntos-reciclaje",
                    params={"latitud": 6.2442, "longitud": -75.5812, "radioKm": 10})
    assert r.status_code == 200
    puntos = r.json()
    assert puntos
    assert all(producto["categoriaId"] in p["categoriasAceptadas"] for p in puntos)


def test_ft06_sin_puntos_cercanos(cliente):
    producto = cliente.get(f"{API}/productos/codigo/QR-001").json()
    r = cliente.get(f"{API}/productos/{producto['productoId']}/puntos-reciclaje",
                    params={"latitud": 4.711, "longitud": -74.0721, "radioKm": 2})  # Bogotá
    assert r.status_code == 200
    assert r.json() == []


def test_ft07_mapa_y_detalle_de_punto(cliente):
    todos = cliente.get(f"{API}/puntos-reciclaje").json()
    assert len(todos) >= 2
    cercanos = cliente.get(f"{API}/puntos-reciclaje/cercanos",
                           params={"latitud": 6.2442, "longitud": -75.5812, "radioKm": 20}).json()
    distancias = [p["distanciaKm"] for p in cercanos]
    assert distancias == sorted(distancias)
    detalle = cliente.get(f"{API}/puntos-reciclaje/{todos[0]['id']}").json()
    assert {"nombre", "direccion", "latitud", "longitud", "horariosAtencion"} <= detalle.keys()


def test_coordenadas_invalidas(cliente):
    r = cliente.get(f"{API}/puntos-reciclaje/cercanos", params={"latitud": 200, "longitud": 0})
    assert r.status_code == 422


# --- FT-08 / FT-09: perfil, EcoPuntos y progreso ---

def test_ft08_perfil_y_ecopuntos(cliente, cabecerasUsuario):
    perfil = cliente.get(f"{API}/perfil", headers=cabecerasUsuario).json()
    assert perfil["correo"] == "ana@correo.co" and perfil["rol"] == "USUARIO"
    assert cliente.get(f"{API}/perfil/ecopuntos", headers=cabecerasUsuario).json()["saldo"] == 0
    _escanear(cliente, cabecerasUsuario, "QR-001")
    ecopuntos = cliente.get(f"{API}/perfil/ecopuntos", headers=cabecerasUsuario).json()
    assert ecopuntos["saldo"] == 10 and len(ecopuntos["movimientos"]) == 1


def test_ft09_progreso_ambiental(cliente, cabecerasUsuario):
    vacio = cliente.get(f"{API}/perfil/progreso", headers=cabecerasUsuario).json()
    assert vacio["totalEscaneos"] == 0 and vacio["tieneProgreso"] is False
    _escanear(cliente, cabecerasUsuario, "QR-001")
    _escanear(cliente, cabecerasUsuario, "QR-002")
    _escanear(cliente, cabecerasUsuario, "QR-999")  # no registrado: no cuenta
    progreso = cliente.get(f"{API}/perfil/progreso", headers=cabecerasUsuario).json()
    assert progreso["totalEscaneos"] == 2
    assert progreso["productosDistintos"] == 2
    assert progreso["tieneProgreso"] is True
    assert sum(progreso["escaneosPorCategoria"].values()) == 2


def test_perfil_requiere_sesion(cliente):
    assert cliente.get(f"{API}/perfil").status_code == 401
    assert cliente.get(f"{API}/perfil", headers={"Authorization": "Bearer basura"}).status_code == 401


# --- Administración: matriz de permisos por rol ---

NUEVO_PRODUCTO = {"nombre": "Lata de aluminio", "descripcion": "Lata 330 ml", "marca": "Genérica",
                  "materialPrincipal": "Aluminio", "categoriaId": 1, "codigoQR": "QR-100"}


@pytest.mark.parametrize("rol,esperado", [("anonimo", 401), ("usuario", 403), ("admin", 201)])
def test_registrar_producto_por_rol(cliente, cabecerasUsuario, cabecerasAdmin, rol, esperado):
    cabeceras = {"anonimo": {}, "usuario": cabecerasUsuario, "admin": cabecerasAdmin}[rol]
    r = cliente.post(f"{API}/admin/productos", headers=cabeceras, json=NUEVO_PRODUCTO)
    assert r.status_code == esperado, r.text


def test_admin_crea_producto_e_instruccion_y_queda_escaneable(cliente, cabecerasAdmin, cabecerasUsuario):
    creado = cliente.post(f"{API}/admin/productos", headers=cabecerasAdmin, json=NUEVO_PRODUCTO).json()
    instr = cliente.post(f"{API}/admin/productos/{creado['id']}/instrucciones", headers=cabecerasAdmin,
                         json={"descripcion": "Aplastar la lata", "tipoDisposicion": "PREPARACION"})
    assert instr.status_code == 201
    ficha = _escanear(cliente, cabecerasUsuario, "QR-100").json()["ficha"]
    assert ficha["recomendaciones"] == ["Aplastar la lata"]

    duplicado = cliente.post(f"{API}/admin/productos", headers=cabecerasAdmin, json=NUEVO_PRODUCTO)
    assert duplicado.status_code == 409


def test_admin_actualiza_producto_e_instruccion(cliente, cabecerasAdmin, cabecerasUsuario):
    producto = cliente.get(f"{API}/productos/codigo/QR-001").json()
    r = cliente.put(f"{API}/admin/productos/{producto['productoId']}", headers=cabecerasAdmin,
                    json={"nombre": "Botella PET 600 ml"})
    assert r.status_code == 200 and r.json()["nombre"] == "Botella PET 600 ml"

    instrucciones = cliente.get(f"{API}/productos/{producto['productoId']}/instrucciones").json()
    r = cliente.put(f"{API}/admin/instrucciones/{instrucciones[0]['id']}", headers=cabecerasAdmin,
                    json={"descripcion": "Nueva descripción"})
    assert r.status_code == 200 and r.json()["descripcion"] == "Nueva descripción"

    prohibido = cliente.put(f"{API}/admin/instrucciones/{instrucciones[0]['id']}", headers=cabecerasUsuario,
                            json={"descripcion": "hack"})
    assert prohibido.status_code == 403


def test_admin_registra_punto_de_reciclaje(cliente, cabecerasAdmin):
    r = cliente.post(f"{API}/admin/puntos-reciclaje", headers=cabecerasAdmin, json={
        "nombre": "Punto Limpio Envigado", "direccion": "Cra 43A # 38 Sur", "latitud": 6.17,
        "longitud": -75.58, "horariosAtencion": "L-V 8:00-17:00", "categoriasAceptadas": [1]})
    assert r.status_code == 201


# --- Panel de administrador (S8) ---

def test_listar_categorias_es_publico(cliente):
    r = cliente.get(f"{API}/categorias")
    assert r.status_code == 200
    categorias = r.json()
    assert categorias and {"id", "nombre", "descripcion", "colorCaneca", "condicion"} <= set(categorias[0])


def test_admin_lista_productos_con_busqueda(cliente, cabecerasAdmin):
    todos = cliente.get(f"{API}/admin/productos", headers=cabecerasAdmin)
    assert todos.status_code == 200 and len(todos.json()) >= 2
    assert {"id", "nombre", "categoriaId", "codigoQR"} <= set(todos.json()[0])
    primero = todos.json()[0]
    porNombre = cliente.get(f"{API}/admin/productos", headers=cabecerasAdmin,
                            params={"busqueda": primero["nombre"][:5].upper()}).json()
    assert primero in porNombre
    porCodigo = cliente.get(f"{API}/admin/productos", headers=cabecerasAdmin,
                            params={"busqueda": primero["codigoQR"]}).json()
    assert porCodigo == [primero]
    assert cliente.get(f"{API}/admin/productos", headers=cabecerasAdmin, params={"busqueda": "zzz-nada"}).json() == []


def test_admin_edita_punto_de_reciclaje(cliente, cabecerasAdmin):
    punto = cliente.get(f"{API}/puntos-reciclaje").json()[0]
    r = cliente.put(f"{API}/admin/puntos-reciclaje/{punto['id']}", headers=cabecerasAdmin,
                    json={"nombre": "Punto renombrado", "latitud": 6.3, "categoriasAceptadas": [1, 2]})
    assert r.status_code == 200, r.text
    esperado = {**punto, "nombre": "Punto renombrado", "latitud": 6.3, "categoriasAceptadas": [1, 2]}
    assert r.json() == esperado
    assert cliente.get(f"{API}/puntos-reciclaje/{punto['id']}").json() == esperado

    assert cliente.put(f"{API}/admin/puntos-reciclaje/9999", headers=cabecerasAdmin,
                       json={"nombre": "X"}).status_code == 404
    assert cliente.put(f"{API}/admin/puntos-reciclaje/{punto['id']}", headers=cabecerasAdmin,
                       json={"latitud": 120}).status_code == 422
