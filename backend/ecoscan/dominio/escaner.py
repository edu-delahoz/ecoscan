"""Patrón State (sección 5.2): estados del proceso de escaneo.

EscanerQR es el contexto; cada estado decide qué hacer con una lectura. En el backend se
instancia uno por solicitud para procesar lo que la app leyó con la cámara.
"""
from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any, Callable


@dataclass
class ResultadoLectura:
    estado: str
    producto: Any | None
    mensaje: str


class EstadoEscaneo(ABC):
    nombre: str

    def iniciar(self, escaner: EscanerQR) -> None:
        escaner.cambiarEstado(Buscando())

    @abstractmethod
    def procesarLectura(self, escaner: EscanerQR, codigoLeido: str) -> ResultadoLectura: ...


class Inactivo(EstadoEscaneo):
    nombre = "INACTIVO"

    def procesarLectura(self, escaner, codigoLeido):
        return ResultadoLectura(self.nombre, None, "El escáner no está activo; ábrelo para escanear.")


class Buscando(EstadoEscaneo):
    nombre = "BUSCANDO"

    def procesarLectura(self, escaner, codigoLeido):
        codigo = (codigoLeido or "").strip()
        if not codigo:
            # HU 1.2.1: sin código detectado, la interfaz sigue activa para reintentar
            return ResultadoLectura(self.nombre, None, "No se detectó un código QR. Intenta nuevamente.")
        producto = escaner.buscarProducto(codigo)
        if producto is None:
            escaner.cambiarEstado(ProductoNoRegistrado())
            return ResultadoLectura(ProductoNoRegistrado.nombre, None,
                                    "El producto no está registrado en EcoScan.")
        escaner.cambiarEstado(ProductoIdentificado())
        return ResultadoLectura(ProductoIdentificado.nombre, producto, "Producto identificado.")


class ProductoIdentificado(EstadoEscaneo):
    nombre = "IDENTIFICADO"

    def procesarLectura(self, escaner, codigoLeido):
        # Una nueva lectura equivale a un nuevo intento
        escaner.iniciar()
        return escaner.procesarLectura(codigoLeido)


class ProductoNoRegistrado(ProductoIdentificado):
    nombre = "NO_REGISTRADO"


class EscanerQR:
    def __init__(self, buscarProducto: Callable[[str], Any | None]):
        self.buscarProducto = buscarProducto
        self._estado: EstadoEscaneo = Inactivo()

    @property
    def nombreEstado(self) -> str:
        return self._estado.nombre

    def cambiarEstado(self, estado: EstadoEscaneo) -> None:
        self._estado = estado

    def iniciar(self) -> None:
        self._estado.iniciar(self)

    def procesarLectura(self, codigoLeido: str) -> ResultadoLectura:
        return self._estado.procesarLectura(self, codigoLeido)
