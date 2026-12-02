"""ServicioPuntos (EcoPuntos) y la regla que los otorga al escanear.

Reglas (deuda técnica 5 y riesgo de seguridad 5 del documento):
- Los puntos solo se asignan en el backend.
- Una misma operación (idOperacion) nunca suma dos veces: protege ante reintentos de red.
- Un mismo producto suma una sola vez por usuario y por día: evita escanear en bucle.
"""
from __future__ import annotations

from ecoscan.dominio.entidades import HistorialPuntos, MovimientoPuntos
from ecoscan.dominio.eventos import ProductoEscaneado
from ecoscan.dominio.excepciones import ConflictoDatos
from ecoscan.puertos.repositorios import IHistorialPuntosRepository

PUNTOS_POR_ESCANEO = 10


class ServicioPuntos:
    def __init__(self, repositorio: IHistorialPuntosRepository):
        self.repositorio = repositorio

    def acreditarPuntos(self, usuarioId: int, cantidad: int, motivo: str, idOperacion: str,
                        productoId: int | None = None, fechaHora=None) -> bool:
        """Devuelve False si la operación ya se había acreditado."""
        if cantidad <= 0:
            raise ValueError("La cantidad de EcoPuntos debe ser positiva")
        if self.repositorio.existeOperacion(usuarioId, idOperacion):
            return False
        movimiento = MovimientoPuntos(usuarioId, cantidad, motivo, idOperacion, productoId)
        if fechaHora is not None:
            movimiento.fechaHora = fechaHora
        try:
            self.repositorio.guardar(movimiento)
        except ConflictoDatos:  # otra petición con la misma operación ganó la carrera
            return False
        return True

    def consultarSaldo(self, usuarioId: int) -> int:
        return self.repositorio.buscarPorUsuario(usuarioId).saldo

    def consultarHistorial(self, usuarioId: int) -> HistorialPuntos:
        return self.repositorio.buscarPorUsuario(usuarioId)


class OtorgadorEcoPuntos:
    """Suscriptor (Observer) del evento ProductoEscaneado. Devuelve los puntos otorgados."""

    def __init__(self, servicioPuntos: ServicioPuntos, puntosPorEscaneo: int = PUNTOS_POR_ESCANEO):
        self.servicioPuntos = servicioPuntos
        self.puntosPorEscaneo = puntosPorEscaneo

    def __call__(self, evento: ProductoEscaneado) -> int:
        historial = self.servicioPuntos.consultarHistorial(evento.usuarioId)
        yaPremiadoHoy = any(m.productoId == evento.productoId and m.fechaHora.date() == evento.fechaHora.date()
                            for m in historial.movimientos)
        if yaPremiadoHoy:
            return 0
        acreditado = self.servicioPuntos.acreditarPuntos(
            evento.usuarioId, self.puntosPorEscaneo, "Escaneo de producto", evento.idOperacion,
            productoId=evento.productoId, fechaHora=evento.fechaHora,
        )
        return self.puntosPorEscaneo if acreditado else 0
