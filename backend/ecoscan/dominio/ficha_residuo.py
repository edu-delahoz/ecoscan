"""Patrón Builder (sección 5.2): ficha del residuo que ve el usuario tras escanear."""
from __future__ import annotations

from dataclasses import dataclass, field

from ecoscan.dominio.entidades import InstruccionReciclaje, Producto, TipoInstruccion
from ecoscan.dominio.estrategias import obtenerEstrategia


@dataclass
class FichaResiduo:
    productoId: int
    codigoQR: str
    nombreProducto: str
    descripcion: str = ""
    marca: str = ""
    materialPrincipal: str = ""
    categoriaId: int | None = None
    tipoResiduo: str | None = None
    condicionMaterial: str | None = None
    colorCaneca: str | None = None
    instrucciones: list[str] = field(default_factory=list)
    recomendaciones: list[str] = field(default_factory=list)
    recomendacionGeneral: str | None = None


class FichaResiduoBuilder:
    def __init__(self) -> None:
        self._ficha: FichaResiduo | None = None

    def conProducto(self, producto: Producto) -> FichaResiduoBuilder:
        self._ficha = FichaResiduo(
            productoId=producto.id, codigoQR=producto.codigoQR.codigo, nombreProducto=producto.nombre,
            descripcion=producto.descripcion, marca=producto.marca, materialPrincipal=producto.materialPrincipal,
        )
        return self

    def conClasificacion(self, producto: Producto) -> FichaResiduoBuilder:
        categoria = producto.categoria
        self._ficha.categoriaId = categoria.id
        self._ficha.tipoResiduo = categoria.nombre
        self._ficha.condicionMaterial = categoria.condicion.value
        self._ficha.colorCaneca = categoria.colorCaneca
        self._ficha.recomendacionGeneral = obtenerEstrategia(categoria.condicion).obtenerRecomendacionGeneral()
        return self

    def conInstrucciones(self, instrucciones: list[InstruccionReciclaje]) -> FichaResiduoBuilder:
        self._ficha.instrucciones = [i.descripcion for i in instrucciones
                                     if i.tipoDisposicion is TipoInstruccion.DISPOSICION]
        return self

    def conRecomendaciones(self, instrucciones: list[InstruccionReciclaje]) -> FichaResiduoBuilder:
        self._ficha.recomendaciones = [i.descripcion for i in instrucciones
                                       if i.tipoDisposicion is TipoInstruccion.PREPARACION]
        return self

    def construir(self) -> FichaResiduo:
        if self._ficha is None:
            raise ValueError("La ficha necesita un producto antes de construirse")
        ficha, self._ficha = self._ficha, None
        return ficha


class DirectorFichaResiduo:
    """Define el orden de construcción de la ficha completa."""

    def construirFichaCompleta(self, producto: Producto,
                               instrucciones: list[InstruccionReciclaje]) -> FichaResiduo:
        return (FichaResiduoBuilder()
                .conProducto(producto)
                .conClasificacion(producto)
                .conInstrucciones(instrucciones)
                .conRecomendaciones(instrucciones)
                .construir())
