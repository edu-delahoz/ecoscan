"""Patrón Strategy (sección 5.2): recomendación general según la condición del material."""
from abc import ABC, abstractmethod

from ecoscan.dominio.entidades import CondicionMaterial


class EstrategiaDisposicion(ABC):
    @abstractmethod
    def obtenerRecomendacionGeneral(self) -> str: ...


class DisposicionReciclable(EstrategiaDisposicion):
    def obtenerRecomendacionGeneral(self) -> str:
        return "Deposítalo limpio y seco en la caneca blanca o llévalo a un punto de reciclaje."


class DisposicionReutilizable(EstrategiaDisposicion):
    def obtenerRecomendacionGeneral(self) -> str:
        return "Antes de desecharlo, considera darle un segundo uso; si no es posible, recíclalo."


class DisposicionCompostable(EstrategiaDisposicion):
    def obtenerRecomendacionGeneral(self) -> str:
        return "Deposítalo en la caneca verde de orgánicos o úsalo en compostaje doméstico."


class DisposicionNoAprovechable(EstrategiaDisposicion):
    def obtenerRecomendacionGeneral(self) -> str:
        return "Deposítalo en la caneca negra; no lo mezcles con materiales aprovechables."


_ESTRATEGIAS: dict[CondicionMaterial, EstrategiaDisposicion] = {
    CondicionMaterial.RECICLABLE: DisposicionReciclable(),
    CondicionMaterial.REUTILIZABLE: DisposicionReutilizable(),
    CondicionMaterial.COMPOSTABLE: DisposicionCompostable(),
    CondicionMaterial.NO_APROVECHABLE: DisposicionNoAprovechable(),
}


def obtenerEstrategia(condicion: CondicionMaterial) -> EstrategiaDisposicion:
    return _ESTRATEGIAS[condicion]
