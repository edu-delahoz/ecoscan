"""Pruebas de contrato de los repositorios (S2).

Cada prueba corre contra todas las implementaciones de las interfaces de ecoscan.puertos.repositorios:
memoria, SQL sobre un SQLite temporal y, si se define ECOSCAN_URL_BD_PRUEBAS, SQL sobre ese PostgreSQL.
Si una implementación pasa este contrato, los servicios funcionan igual con ella.
"""
from __future__ import annotations

from datetime import date, datetime

import pytest

from ecoscan.dominio.entidades import (
    Administrador,
    CategoriaResiduo,
    CodigoQR,
    CondicionMaterial,
    ConsultaQR,
    InstruccionReciclaje,
    MovimientoPuntos,
    Producto,
    PuntoReciclaje,
    TipoInstruccion,
    Ubicacion,
    UsuarioComun,
)
from ecoscan.dominio.excepciones import ConflictoDatos
from tests.contrato.conftest import Repositorios


def _categoria(repos: Repositorios, nombre: str = "Aprovechables") -> CategoriaResiduo:
    return repos.categorias.guardar(CategoriaResiduo(0, nombre, "Limpios y secos", "Blanca",
                                                     CondicionMaterial.RECICLABLE))


def _producto(repos: Repositorios, codigo: str = "QR-100", categoria: CategoriaResiduo | None = None) -> Producto:
    categoria = categoria or _categoria(repos)
    return repos.productos.guardar(Producto(0, "Botella", "PET 600 ml", "Genérica", "PET", categoria,
                                            CodigoQR(codigo, date(2026, 11, 30))))


def _usuario(repos: Repositorios, correo: str = "ana@correo.co") -> UsuarioComun:
    return repos.usuarios.guardar(UsuarioComun(0, "Ana Pérez", correo, "hash-de-ana"))


# ---------- IUsuarioRepository ----------

def test_usuario_guardar_asigna_id_y_se_recupera_por_id(repos):
    usuario = _usuario(repos)
    assert usuario.id > 0
    assert repos.usuarios.buscarPorId(usuario.id) == usuario


def test_usuario_conserva_su_rol(repos):
    admin = repos.usuarios.guardar(Administrador(0, "Admin", "admin@ecoscan.co", "hash"))
    recuperado = repos.usuarios.buscarPorId(admin.id)
    assert isinstance(recuperado, Administrador) and recuperado.esAdministrador()
    assert isinstance(repos.usuarios.buscarPorId(_usuario(repos).id), UsuarioComun)


def test_usuario_conserva_su_perfil(repos):
    usuario = _usuario(repos)
    perfil = repos.usuarios.buscarPorId(usuario.id).perfil
    assert perfil.nombreUsuario == "Ana Pérez" and perfil.fechaRegistro == usuario.perfil.fechaRegistro


def test_usuario_buscar_por_correo_ignora_mayusculas_y_espacios(repos):
    usuario = _usuario(repos)
    assert repos.usuarios.buscarPorCorreo("  ANA@Correo.co ") == usuario


def test_usuario_inexistente_devuelve_none(repos):
    assert repos.usuarios.buscarPorId(999) is None
    assert repos.usuarios.buscarPorCorreo("nadie@correo.co") is None


def test_usuario_correo_unico(repos):
    _usuario(repos)
    with pytest.raises(ConflictoDatos):
        _usuario(repos)


# ---------- ICategoriaRepository ----------

def test_categoria_guardar_y_buscar(repos):
    categoria = _categoria(repos)
    assert categoria.id > 0
    assert repos.categorias.buscarPorId(categoria.id) == categoria
    assert repos.categorias.buscarPorId(999) is None


def test_categoria_obtener_todas_en_orden_de_creacion(repos):
    primera, segunda = _categoria(repos, "Aprovechables"), _categoria(repos, "Orgánicos")
    assert repos.categorias.obtenerTodas() == [primera, segunda]


# ---------- IProductoRepository ----------

def test_producto_guardar_asigna_id_tambien_al_codigo_qr(repos):
    producto = _producto(repos)
    assert producto.id > 0 and producto.codigoQR.id == producto.id
    assert repos.productos.buscarPorId(producto.id) == producto


def test_producto_buscar_por_codigo_trae_categoria_y_fecha_del_qr(repos):
    producto = _producto(repos)
    encontrado = repos.productos.buscarPorCodigo("QR-100")
    assert encontrado == producto
    assert encontrado.categoria.nombre == "Aprovechables"
    assert encontrado.codigoQR.fechaGeneracion == date(2026, 11, 30)


def test_producto_inexistente_devuelve_none(repos):
    assert repos.productos.buscarPorCodigo("QR-NO-EXISTE") is None
    assert repos.productos.buscarPorId(999) is None


def test_producto_codigo_qr_unico(repos):
    categoria = _categoria(repos)
    _producto(repos, "QR-100", categoria)
    with pytest.raises(ConflictoDatos):
        _producto(repos, "QR-100", categoria)


def test_producto_actualizar_persiste_datos_y_categoria(repos):
    producto = _producto(repos)
    organicos = _categoria(repos, "Orgánicos")
    producto.actualizarInformacion(nombre="Botella retornable", categoria=organicos)
    repos.productos.actualizar(producto)
    recuperado = repos.productos.buscarPorId(producto.id)
    assert recuperado.nombre == "Botella retornable" and recuperado.categoria == organicos


# ---------- IInstruccionRepository ----------

def test_instrucciones_por_producto_en_orden(repos):
    botella = _producto(repos, "QR-100")
    frasco = _producto(repos, "QR-200", botella.categoria)
    primera = repos.instrucciones.guardar(InstruccionReciclaje(0, botella.id, "Vacíala", TipoInstruccion.PREPARACION))
    segunda = repos.instrucciones.guardar(InstruccionReciclaje(0, botella.id, "Caneca blanca",
                                                               TipoInstruccion.DISPOSICION))
    repos.instrucciones.guardar(InstruccionReciclaje(0, frasco.id, "Sin romperlo", TipoInstruccion.DISPOSICION))
    assert repos.instrucciones.obtenerPorProducto(botella.id) == [primera, segunda]
    assert repos.instrucciones.buscarPorId(segunda.id) == segunda
    assert repos.instrucciones.buscarPorId(999) is None


def test_instruccion_actualizar(repos):
    producto = _producto(repos)
    instruccion = repos.instrucciones.guardar(InstruccionReciclaje(0, producto.id, "Vacíala",
                                                                   TipoInstruccion.PREPARACION))
    instruccion.actualizarInstruccion("Vacíala y aplástala", TipoInstruccion.DISPOSICION)
    repos.instrucciones.actualizar(instruccion)
    assert repos.instrucciones.buscarPorId(instruccion.id) == instruccion


# ---------- IConsultaRepository ----------

def test_consultas_por_usuario_incluye_codigos_no_registrados(repos):
    ana, luis = _usuario(repos), _usuario(repos, "luis@correo.co")
    producto = _producto(repos)
    momento = datetime(2026, 12, 1, 10, 30, 15, 123456)
    identificada = repos.consultas.guardar(ConsultaQR(ana.id, "QR-100", "op-1", producto.id,
                                                      producto.categoria.id, momento))
    noRegistrada = repos.consultas.guardar(ConsultaQR(ana.id, "QR-RARO", "op-2", None, None, momento))
    repos.consultas.guardar(ConsultaQR(luis.id, "QR-100", "op-3", producto.id, producto.categoria.id, momento))
    assert identificada.id > 0
    assert repos.consultas.buscarPorUsuario(ana.id) == [identificada, noRegistrada]
    assert repos.consultas.buscarPorUsuario(999) == []


# ---------- IHistorialPuntosRepository ----------

def test_historial_y_saldo_por_usuario(repos):
    ana, luis = _usuario(repos), _usuario(repos, "luis@correo.co")
    producto = _producto(repos)
    momento = datetime(2026, 12, 1, 9, 0, 0, 500)
    m1 = repos.historial.guardar(MovimientoPuntos(ana.id, 10, "Escaneo", "op-1", producto.id, momento))
    m2 = repos.historial.guardar(MovimientoPuntos(ana.id, 5, "Bono", "op-2", None, momento))
    repos.historial.guardar(MovimientoPuntos(luis.id, 10, "Escaneo", "op-1", producto.id, momento))
    historial = repos.historial.buscarPorUsuario(ana.id)
    assert historial.usuarioId == ana.id and historial.movimientos == [m1, m2] and historial.saldo == 15
    assert repos.historial.buscarPorUsuario(999).saldo == 0


def test_existe_operacion_es_por_usuario(repos):
    ana, luis = _usuario(repos), _usuario(repos, "luis@correo.co")
    repos.historial.guardar(MovimientoPuntos(ana.id, 10, "Escaneo", "op-1"))
    assert repos.historial.existeOperacion(ana.id, "op-1")
    assert not repos.historial.existeOperacion(ana.id, "op-2")
    assert not repos.historial.existeOperacion(luis.id, "op-1")


def test_operacion_unica_por_usuario(repos):
    ana = _usuario(repos)
    repos.historial.guardar(MovimientoPuntos(ana.id, 10, "Escaneo", "op-1"))
    with pytest.raises(ConflictoDatos):
        repos.historial.guardar(MovimientoPuntos(ana.id, 10, "Escaneo", "op-1"))
    assert repos.historial.buscarPorUsuario(ana.id).saldo == 10


# ---------- IPuntoReciclajeRepository ----------

def test_puntos_de_reciclaje_con_ubicacion_y_categorias(repos):
    aprovechables, organicos = _categoria(repos, "Aprovechables"), _categoria(repos, "Orgánicos")
    laureles = repos.puntosReciclaje.guardar(PuntoReciclaje(
        0, "Punto Limpio Laureles", "Circular 1 # 70-10", Ubicacion(6.2455, -75.59), "L-S 8:00-18:00",
        [aprovechables.id, organicos.id]))
    robledo = repos.puntosReciclaje.guardar(PuntoReciclaje(
        0, "Centro de Acopio Robledo", "Cl 65 # 88-20", Ubicacion(6.2785, -75.594), "L-V 8:00-16:00"))
    assert laureles.id > 0
    assert repos.puntosReciclaje.buscarPorId(laureles.id) == laureles
    assert repos.puntosReciclaje.buscarPorId(robledo.id).categoriasAceptadas == []
    assert repos.puntosReciclaje.obtenerTodos() == [laureles, robledo]
    assert repos.puntosReciclaje.buscarPorId(999) is None


# ---------- Solo base de datos: los datos sobreviven y el esquema coincide ----------

def test_los_datos_sobreviven_a_un_reinicio(repos, reabrir):
    usuario = _usuario(repos)
    producto = _producto(repos)
    nuevos = reabrir()
    assert nuevos.usuarios.buscarPorCorreo("ana@correo.co") == usuario
    assert nuevos.productos.buscarPorCodigo("QR-100") == producto


def test_migraciones_coinciden_con_los_modelos(repos, urlBD):
    if urlBD is None:
        pytest.skip("la memoria no tiene esquema")
    from alembic.autogenerate import compare_metadata
    from alembic.migration import MigrationContext
    from sqlalchemy import create_engine

    from ecoscan.persistencia.sql import Base, normalizarUrl

    motor = create_engine(normalizarUrl(urlBD))
    with motor.connect() as conexion:
        diferencias = compare_metadata(MigrationContext.configure(conexion), Base.metadata)
    motor.dispose()
    assert diferencias == []


# ---------- Métodos del panel de administrador (S8) ----------

def test_producto_obtener_todos_en_orden_de_creacion(repos):
    assert repos.productos.obtenerTodos() == []
    categoria = _categoria(repos)
    botella, lata = _producto(repos, "QR-100", categoria), _producto(repos, "QR-200", categoria)
    assert repos.productos.obtenerTodos() == [botella, lata]


def test_punto_actualizar_persiste_datos_ubicacion_y_categorias(repos):
    aprovechables, organicos = _categoria(repos, "Aprovechables"), _categoria(repos, "Orgánicos")
    punto = repos.puntosReciclaje.guardar(PuntoReciclaje(
        0, "Punto Limpio Laureles", "Circular 1 # 70-10", Ubicacion(6.2455, -75.59), "L-S 8:00-18:00",
        [aprovechables.id]))
    punto.nombre, punto.ubicacion, punto.categoriasAceptadas = "Punto Laureles", Ubicacion(6.25, -75.6), [aprovechables.id, organicos.id]
    repos.puntosReciclaje.actualizar(punto)
    assert repos.puntosReciclaje.buscarPorId(punto.id) == punto
    assert repos.puntosReciclaje.obtenerTodos() == [punto]
