"""Interfaces de persistencia (diagrama «Servicios y repositorios», sección 4.2).

Los servicios dependen de estas abstracciones (DIP). Hoy las implementa persistencia/memoria.py;
cuando exista la base de datos bastará con otra implementación sin tocar los servicios.
"""
from __future__ import annotations

from abc import ABC, abstractmethod

from ecoscan.dominio.entidades import (
    CategoriaResiduo,
    ConsultaQR,
    HistorialPuntos,
    InstruccionReciclaje,
    MovimientoPuntos,
    Producto,
    PuntoReciclaje,
    Usuario,
)


class IUsuarioRepository(ABC):
    @abstractmethod
    def guardar(self, usuario: Usuario) -> Usuario: ...

    @abstractmethod
    def buscarPorCorreo(self, correo: str) -> Usuario | None: ...

    @abstractmethod
    def buscarPorId(self, usuarioId: int) -> Usuario | None: ...


class ICategoriaRepository(ABC):
    @abstractmethod
    def guardar(self, categoria: CategoriaResiduo) -> CategoriaResiduo: ...

    @abstractmethod
    def buscarPorId(self, categoriaId: int) -> CategoriaResiduo | None: ...

    @abstractmethod
    def obtenerTodas(self) -> list[CategoriaResiduo]: ...


class IProductoRepository(ABC):
    @abstractmethod
    def guardar(self, producto: Producto) -> Producto: ...

    @abstractmethod
    def buscarPorCodigo(self, codigo: str) -> Producto | None: ...

    @abstractmethod
    def buscarPorId(self, productoId: int) -> Producto | None: ...

    @abstractmethod
    def obtenerTodos(self) -> list[Producto]: ...

    @abstractmethod
    def actualizar(self, producto: Producto) -> Producto: ...


class IInstruccionRepository(ABC):
    @abstractmethod
    def guardar(self, instruccion: InstruccionReciclaje) -> InstruccionReciclaje: ...

    @abstractmethod
    def obtenerPorProducto(self, productoId: int) -> list[InstruccionReciclaje]: ...

    @abstractmethod
    def buscarPorId(self, instruccionId: int) -> InstruccionReciclaje | None: ...

    @abstractmethod
    def actualizar(self, instruccion: InstruccionReciclaje) -> InstruccionReciclaje: ...


class IConsultaRepository(ABC):
    @abstractmethod
    def guardar(self, consulta: ConsultaQR) -> ConsultaQR: ...

    @abstractmethod
    def buscarPorUsuario(self, usuarioId: int) -> list[ConsultaQR]: ...


class IHistorialPuntosRepository(ABC):
    @abstractmethod
    def guardar(self, movimiento: MovimientoPuntos) -> MovimientoPuntos: ...

    @abstractmethod
    def buscarPorUsuario(self, usuarioId: int) -> HistorialPuntos: ...

    @abstractmethod
    def existeOperacion(self, usuarioId: int, idOperacion: str) -> bool: ...


class IPuntoReciclajeRepository(ABC):
    @abstractmethod
    def guardar(self, punto: PuntoReciclaje) -> PuntoReciclaje: ...

    @abstractmethod
    def obtenerTodos(self) -> list[PuntoReciclaje]: ...

    @abstractmethod
    def buscarPorId(self, puntoId: int) -> PuntoReciclaje | None: ...

    @abstractmethod
    def actualizar(self, punto: PuntoReciclaje) -> PuntoReciclaje: ...
