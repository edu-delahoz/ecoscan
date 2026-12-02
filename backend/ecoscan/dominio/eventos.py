"""Patrón Observer (sección 5.2): quien publica un evento no conoce a sus suscriptores."""
from collections import defaultdict
from dataclasses import dataclass
from datetime import datetime
from typing import Any, Callable


@dataclass(frozen=True)
class ProductoEscaneado:
    usuarioId: int
    productoId: int
    idOperacion: str
    fechaHora: datetime


class PublicadorEventos:
    def __init__(self) -> None:
        self._suscriptores: dict[type, list[Callable[[Any], Any]]] = defaultdict(list)

    def suscribir(self, tipoEvento: type, manejador: Callable[[Any], Any]) -> None:
        self._suscriptores[tipoEvento].append(manejador)

    def publicar(self, evento: Any) -> list[Any]:
        """Notifica a los suscriptores y devuelve lo que cada uno respondió."""
        return [manejador(evento) for manejador in self._suscriptores[type(evento)]]
