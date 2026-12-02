"""Repositorios en memoria (capa 3 - persistencia).

Implementan las interfaces de ecoscan.puertos.repositorios. Sirven para desarrollo y pruebas;
los datos se pierden al reiniciar. La versión con base de datos está en persistencia/sql.py; las dos
cumplen el mismo contrato (tests/contrato), incluidas las restricciones de unicidad.
"""
from __future__ import annotations

import itertools
from threading import Lock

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
from ecoscan.dominio.excepciones import ConflictoDatos
from ecoscan.puertos.repositorios import (
    ICategoriaRepository,
    IConsultaRepository,
    IHistorialPuntosRepository,
    IInstruccionRepository,
    IProductoRepository,
    IPuntoReciclajeRepository,
    IUsuarioRepository,
)


class _AlmacenMemoria:
    """Diccionario por id con autoincremento y bloqueo (FastAPI atiende en varios hilos)."""

    def __init__(self) -> None:
        self._datos: dict[int, object] = {}
        self._secuencia = itertools.count(1)
        self._bloqueo = Lock()

    def _insertar(self, entidad, repetido=None):
        """repetido(otra) dice si otra entidad ya ocupa un valor único (como la restricción UNIQUE de la BD)."""
        with self._bloqueo:
            if repetido and any(o.id != entidad.id and repetido(o) for o in self._datos.values()):
                raise ConflictoDatos("Ya existe un registro con esos datos")
            if not entidad.id:
                entidad.id = next(self._secuencia)
            self._datos[entidad.id] = entidad
        return entidad

    def _buscar(self, entidadId: int):
        return self._datos.get(entidadId)

    def _todos(self) -> list:
        return list(self._datos.values())


class RepositorioUsuario(_AlmacenMemoria, IUsuarioRepository):
    def guardar(self, usuario: Usuario) -> Usuario:
        return self._insertar(usuario, lambda otro: otro.correo == usuario.correo)

    def buscarPorCorreo(self, correo: str) -> Usuario | None:
        correo = correo.strip().lower()
        return next((u for u in self._todos() if u.correo == correo), None)

    def buscarPorId(self, usuarioId: int) -> Usuario | None:
        return self._buscar(usuarioId)


class RepositorioCategoria(_AlmacenMemoria, ICategoriaRepository):
    def guardar(self, categoria: CategoriaResiduo) -> CategoriaResiduo:
        return self._insertar(categoria)

    def buscarPorId(self, categoriaId: int) -> CategoriaResiduo | None:
        return self._buscar(categoriaId)

    def obtenerTodas(self) -> list[CategoriaResiduo]:
        return self._todos()


class RepositorioProducto(_AlmacenMemoria, IProductoRepository):
    def guardar(self, producto: Producto) -> Producto:
        self._insertar(producto, lambda otro: otro.codigoQR.codigo == producto.codigoQR.codigo)
        producto.codigoQR.id = producto.id
        return producto

    def buscarPorCodigo(self, codigo: str) -> Producto | None:
        return next((p for p in self._todos() if p.codigoQR.codigo == codigo), None)

    def buscarPorId(self, productoId: int) -> Producto | None:
        return self._buscar(productoId)

    def obtenerTodos(self) -> list[Producto]:
        return self._todos()

    def actualizar(self, producto: Producto) -> Producto:
        return self._insertar(producto)


class RepositorioInstruccion(_AlmacenMemoria, IInstruccionRepository):
    def guardar(self, instruccion: InstruccionReciclaje) -> InstruccionReciclaje:
        return self._insertar(instruccion)

    def obtenerPorProducto(self, productoId: int) -> list[InstruccionReciclaje]:
        return [i for i in self._todos() if i.productoId == productoId]

    def buscarPorId(self, instruccionId: int) -> InstruccionReciclaje | None:
        return self._buscar(instruccionId)

    def actualizar(self, instruccion: InstruccionReciclaje) -> InstruccionReciclaje:
        return self._insertar(instruccion)


class RepositorioConsulta(_AlmacenMemoria, IConsultaRepository):
    def guardar(self, consulta: ConsultaQR) -> ConsultaQR:
        return self._insertar(consulta)

    def buscarPorUsuario(self, usuarioId: int) -> list[ConsultaQR]:
        return [c for c in self._todos() if c.usuarioId == usuarioId]


class RepositorioHistorialPuntos(_AlmacenMemoria, IHistorialPuntosRepository):
    def guardar(self, movimiento: MovimientoPuntos) -> MovimientoPuntos:
        return self._insertar(movimiento, lambda otro: (otro.usuarioId, otro.idOperacion)
                              == (movimiento.usuarioId, movimiento.idOperacion))

    def buscarPorUsuario(self, usuarioId: int) -> HistorialPuntos:
        return HistorialPuntos(usuarioId, [m for m in self._todos() if m.usuarioId == usuarioId])

    def existeOperacion(self, usuarioId: int, idOperacion: str) -> bool:
        return any(m.usuarioId == usuarioId and m.idOperacion == idOperacion for m in self._todos())


class RepositorioPuntoReciclaje(_AlmacenMemoria, IPuntoReciclajeRepository):
    def guardar(self, punto: PuntoReciclaje) -> PuntoReciclaje:
        return self._insertar(punto)

    def obtenerTodos(self) -> list[PuntoReciclaje]:
        return self._todos()

    def buscarPorId(self, puntoId: int) -> PuntoReciclaje | None:
        return self._buscar(puntoId)

    def actualizar(self, punto: PuntoReciclaje) -> PuntoReciclaje:
        return self._insertar(punto)
