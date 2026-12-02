"""Casos de prueba unitarios UT-01 a UT-07 del documento de diseño (sección 7.3)."""
import pytest

from ecoscan.dominio.entidades import CondicionMaterial, TipoInstruccion, Ubicacion
from ecoscan.dominio.excepciones import ConflictoDatos, EntidadNoEncontrada
from ecoscan.persistencia.datos_semilla import cargarDatosSemilla
from ecoscan.persistencia.memoria import (
    RepositorioCategoria,
    RepositorioHistorialPuntos,
    RepositorioInstruccion,
    RepositorioProducto,
    RepositorioPuntoReciclaje,
)
from ecoscan.servicios.productos import DatosProducto, ServicioProductos
from ecoscan.servicios.puntos import ServicioPuntos
from ecoscan.servicios.reciclaje import ServicioReciclaje
from ecoscan.servicios.ubicacion import ServicioUbicacion


@pytest.fixture
def repos():
    repositorios = {
        "categorias": RepositorioCategoria(),
        "productos": RepositorioProducto(),
        "instrucciones": RepositorioInstruccion(),
        "puntosReciclaje": RepositorioPuntoReciclaje(),
    }
    cargarDatosSemilla(**repositorios)
    return repositorios


@pytest.fixture
def servicioProductos(repos) -> ServicioProductos:
    return ServicioProductos(repos["productos"], repos["categorias"])


def test_ut01_consultar_producto_con_qr_registrado(servicioProductos):
    producto = servicioProductos.consultarPorCodigoQR("QR-001")

    assert producto is not None
    assert producto.codigoQR.codigo == "QR-001"
    assert producto.nombre == "Botella plástica PET"


def test_ut02_consultar_qr_no_registrado_no_lanza_excepcion(servicioProductos):
    assert servicioProductos.consultarPorCodigoQR("QR-999") is None


def test_ut03_obtener_clasificacion_del_residuo(repos, servicioProductos):
    servicioReciclaje = ServicioReciclaje(repos["instrucciones"])
    producto = servicioProductos.consultarPorCodigoQR("QR-001")

    clasificacion = servicioReciclaje.consultarClasificacion(producto)

    assert clasificacion.categoria == "Aprovechables"
    assert clasificacion.condicion == CondicionMaterial.RECICLABLE
    assert clasificacion.colorCaneca == "Blanca"


def test_ut04_obtener_instrucciones_de_disposicion(repos, servicioProductos):
    servicioReciclaje = ServicioReciclaje(repos["instrucciones"])
    producto = servicioProductos.consultarPorCodigoQR("QR-001")

    instrucciones = servicioReciclaje.obtenerInstrucciones(producto.id)

    assert instrucciones, "el producto semilla debe tener instrucciones"
    assert all(i.productoId == producto.id for i in instrucciones)
    tipos = {i.tipoDisposicion for i in instrucciones}
    assert {TipoInstruccion.DISPOSICION, TipoInstruccion.PREPARACION} <= tipos


class ProveedorMapasSimulado:
    """Simula el proveedor de mapas: distancia fija conocida por punto."""

    def __init__(self, distancias: dict[str, float]):
        self.distancias = distancias

    def calcularDistanciaKm(self, origen: Ubicacion, destino: Ubicacion) -> float:
        return self.distancias.get(f"{destino.latitud},{destino.longitud}", 999.0)


def test_ut05_consultar_puntos_cercanos(repos):
    puntos = repos["puntosReciclaje"].obtenerTodos()
    cercano, lejano = puntos[0], puntos[1]
    proveedor = ProveedorMapasSimulado({
        f"{cercano.ubicacion.latitud},{cercano.ubicacion.longitud}": 0.8,
        f"{lejano.ubicacion.latitud},{lejano.ubicacion.longitud}": 12.0,
    })
    servicio = ServicioUbicacion(repos["puntosReciclaje"], proveedor)

    resultado = servicio.consultarCercanos(Ubicacion(6.25, -75.57), radioKm=5)

    assert [r.punto.id for r in resultado] == [cercano.id]
    assert resultado[0].distanciaKm == 0.8
    assert resultado[0].punto.ubicacion == cercano.ubicacion


def test_ut06_saldo_de_usuario_sin_actividades_es_cero():
    servicio = ServicioPuntos(RepositorioHistorialPuntos())
    assert servicio.consultarSaldo(usuarioId=42) == 0


def test_ut07_registrar_producto_en_el_catalogo(repos, servicioProductos):
    datos = DatosProducto(
        nombre="Lata de aluminio",
        descripcion="Lata de bebida de 330 ml",
        marca="Genérica",
        materialPrincipal="Aluminio",
        categoriaId=1,
        codigoQR="QR-100",
    )

    creado = servicioProductos.registrarProducto(datos)
    consultado = servicioProductos.consultarPorCodigoQR("QR-100")

    assert consultado is not None and consultado.id == creado.id
    assert consultado.nombre == "Lata de aluminio"
    assert consultado.materialPrincipal == "Aluminio"
    assert consultado.categoria.id == 1


def test_ut07_no_permite_qr_duplicado(servicioProductos):
    datos = DatosProducto(nombre="Otro", descripcion="x", marca="y", materialPrincipal="z",
                          categoriaId=1, codigoQR="QR-001")
    with pytest.raises(ConflictoDatos):
        servicioProductos.registrarProducto(datos)


def test_ut07_categoria_inexistente(servicioProductos):
    datos = DatosProducto(nombre="Otro", descripcion="x", marca="y", materialPrincipal="z",
                          categoriaId=999, codigoQR="QR-101")
    with pytest.raises(EntidadNoEncontrada):
        servicioProductos.registrarProducto(datos)
