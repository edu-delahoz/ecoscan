"""Interfaces hacia servicios externos o técnicos."""
from abc import ABC, abstractmethod

from ecoscan.dominio.entidades import Ubicacion


class IProveedorMapas(ABC):
    @abstractmethod
    def calcularDistanciaKm(self, origen: Ubicacion, destino: Ubicacion) -> float: ...


class IHasheadorClaves(ABC):
    @abstractmethod
    def generarHash(self, clave: str) -> str: ...

    @abstractmethod
    def verificar(self, clave: str, claveHash: str) -> bool: ...
