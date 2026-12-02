"""UT-08 (patrón State) y reglas de EcoPuntos, Builder, Strategy y Observer."""
from datetime import datetime

from ecoscan.dominio.entidades import CondicionMaterial
from ecoscan.dominio.escaner import EscanerQR
from ecoscan.dominio.estrategias import obtenerEstrategia
from ecoscan.dominio.eventos import PublicadorEventos, ProductoEscaneado
from ecoscan.persistencia.memoria import RepositorioHistorialPuntos
from ecoscan.servicios.puntos import OtorgadorEcoPuntos, PUNTOS_POR_ESCANEO, ServicioPuntos


def test_ut08_escaner_sigue_activo_si_no_detecta_codigo():
    consultas = []
    escaner = EscanerQR(buscarProducto=lambda codigo: consultas.append(codigo))
    escaner.iniciar()

    resultado = escaner.procesarLectura("   ")

    assert resultado.estado == "BUSCANDO"
    assert escaner.nombreEstado == "BUSCANDO"
    assert resultado.producto is None
    assert consultas == [], "no se debe consultar el catálogo sin código detectado"


def test_escaner_transiciones_identificado_y_no_registrado():
    catalogo = {"QR-001": "producto-1"}
    escaner = EscanerQR(buscarProducto=catalogo.get)

    assert escaner.nombreEstado == "INACTIVO"
    escaner.iniciar()
    assert escaner.procesarLectura("QR-001").estado == "IDENTIFICADO"
    # Reintento tras un resultado: vuelve a buscar
    escaner.iniciar()
    resultado = escaner.procesarLectura("QR-999")
    assert resultado.estado == "NO_REGISTRADO"
    assert resultado.producto is None


def test_estrategia_por_condicion_material():
    for condicion in CondicionMaterial:
        assert obtenerEstrategia(condicion).obtenerRecomendacionGeneral()


def _evento(usuarioId=1, productoId=10, idOperacion="op-1", fecha=None):
    return ProductoEscaneado(usuarioId=usuarioId, productoId=productoId, idOperacion=idOperacion,
                             fechaHora=fecha or datetime(2026, 12, 1, 10, 0))


def test_observer_otorga_puntos_y_evita_duplicados():
    servicioPuntos = ServicioPuntos(RepositorioHistorialPuntos())
    publicador = PublicadorEventos()
    publicador.suscribir(ProductoEscaneado, OtorgadorEcoPuntos(servicioPuntos))

    assert publicador.publicar(_evento()) == [PUNTOS_POR_ESCANEO]
    # Misma operación reenviada (reintento de red): no suma
    assert publicador.publicar(_evento()) == [0]
    # Mismo producto el mismo día con otra operación: no suma
    assert publicador.publicar(_evento(idOperacion="op-2")) == [0]
    # Otro producto: suma
    assert publicador.publicar(_evento(productoId=11, idOperacion="op-3")) == [PUNTOS_POR_ESCANEO]

    assert servicioPuntos.consultarSaldo(1) == 2 * PUNTOS_POR_ESCANEO
    assert len(servicioPuntos.consultarHistorial(1).movimientos) == 2


def test_mismo_producto_otro_dia_si_suma():
    servicioPuntos = ServicioPuntos(RepositorioHistorialPuntos())
    otorgador = OtorgadorEcoPuntos(servicioPuntos)
    otorgador(_evento(idOperacion="a"))
    assert otorgador(_evento(idOperacion="b", fecha=datetime(2026, 12, 2, 9, 0))) == PUNTOS_POR_ESCANEO
