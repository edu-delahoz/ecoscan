"""EcoScanFacade (patrón Facade, sección 5.2): punto único para el proceso de escaneo.

Coordina escáner (State), catálogo, ficha (Builder), registro de la consulta y el evento que
otorga EcoPuntos (Observer). La capa API solo habla con esta clase para escanear.
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime

from ecoscan.dominio.entidades import ConsultaQR
from ecoscan.dominio.escaner import EscanerQR
from ecoscan.dominio.eventos import ProductoEscaneado, PublicadorEventos
from ecoscan.dominio.ficha_residuo import DirectorFichaResiduo, FichaResiduo
from ecoscan.servicios.consultas import ServicioConsultas
from ecoscan.servicios.productos import ServicioProductos
from ecoscan.servicios.reciclaje import ServicioReciclaje


@dataclass
class ResultadoEscaneo:
    estado: str
    mensaje: str
    ficha: FichaResiduo | None = None
    puntosOtorgados: int = 0


class EcoScanFacade:
    def __init__(self, servicioProductos: ServicioProductos, servicioReciclaje: ServicioReciclaje,
                 servicioConsultas: ServicioConsultas, publicador: PublicadorEventos,
                 director: DirectorFichaResiduo | None = None):
        self.servicioProductos = servicioProductos
        self.servicioReciclaje = servicioReciclaje
        self.servicioConsultas = servicioConsultas
        self.publicador = publicador
        self.director = director or DirectorFichaResiduo()

    def obtenerFicha(self, codigoQR: str) -> FichaResiduo | None:
        producto = self.servicioProductos.consultarPorCodigoQR(codigoQR)
        return self._fichaDe(producto) if producto else None

    def obtenerFichaPorId(self, productoId: int) -> FichaResiduo:
        return self._fichaDe(self.servicioProductos.consultarPorId(productoId))

    def escanearCodigo(self, usuarioId: int, codigoLeido: str, idOperacion: str) -> ResultadoEscaneo:
        escaner = EscanerQR(buscarProducto=self.servicioProductos.consultarPorCodigoQR)
        escaner.iniciar()
        lectura = escaner.procesarLectura(codigoLeido)
        if lectura.estado == "BUSCANDO":
            return ResultadoEscaneo(lectura.estado, lectura.mensaje)

        producto = lectura.producto
        ahora = datetime.now()
        self.servicioConsultas.registrarConsulta(ConsultaQR(
            usuarioId=usuarioId, codigoLeido=codigoLeido.strip(), idOperacion=idOperacion,
            productoId=producto.id if producto else None,
            categoriaId=producto.categoria.id if producto else None, fechaHora=ahora,
        ))
        if producto is None:
            return ResultadoEscaneo(lectura.estado, lectura.mensaje)

        respuestas = self.publicador.publicar(ProductoEscaneado(usuarioId, producto.id, idOperacion, ahora))
        puntos = sum(r for r in respuestas if isinstance(r, int))
        return ResultadoEscaneo(lectura.estado, lectura.mensaje, self._fichaDe(producto), puntos)

    def _fichaDe(self, producto) -> FichaResiduo:
        return self.director.construirFichaCompleta(
            producto, self.servicioReciclaje.obtenerInstrucciones(producto.id))
