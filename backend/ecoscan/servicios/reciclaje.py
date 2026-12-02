"""ServicioReciclaje: clasificación del residuo e instrucciones de disposición."""
from __future__ import annotations

from dataclasses import dataclass

from ecoscan.dominio.entidades import CondicionMaterial, InstruccionReciclaje, Producto, TipoInstruccion
from ecoscan.dominio.excepciones import EntidadNoEncontrada
from ecoscan.puertos.repositorios import IInstruccionRepository


@dataclass(frozen=True)
class Clasificacion:
    categoria: str
    condicion: CondicionMaterial
    colorCaneca: str


class ServicioReciclaje:
    def __init__(self, repositorio: IInstruccionRepository):
        self.repositorio = repositorio

    def consultarClasificacion(self, producto: Producto) -> Clasificacion:
        categoria = producto.categoria
        return Clasificacion(categoria.nombre, categoria.condicion, categoria.colorCaneca)

    def obtenerInstrucciones(self, productoId: int) -> list[InstruccionReciclaje]:
        return self.repositorio.obtenerPorProducto(productoId)

    def registrarInstruccion(self, productoId: int, descripcion: str,
                             tipoDisposicion: TipoInstruccion) -> InstruccionReciclaje:
        return self.repositorio.guardar(InstruccionReciclaje(0, productoId, descripcion, tipoDisposicion))

    def actualizarInstruccion(self, instruccionId: int, descripcion: str | None = None,
                              tipoDisposicion: TipoInstruccion | None = None) -> InstruccionReciclaje:
        instruccion = self.repositorio.buscarPorId(instruccionId)
        if instruccion is None:
            raise EntidadNoEncontrada(f"No existe la instrucción {instruccionId}")
        instruccion.actualizarInstruccion(descripcion, tipoDisposicion)
        return self.repositorio.actualizar(instruccion)
