"""ServicioUbicacion: puntos de reciclaje y búsqueda de los cercanos a una ubicación."""
from __future__ import annotations

from dataclasses import dataclass

from ecoscan.dominio.entidades import PuntoReciclaje, Ubicacion
from ecoscan.dominio.excepciones import EntidadNoEncontrada
from ecoscan.puertos.proveedores import IProveedorMapas
from ecoscan.puertos.repositorios import IPuntoReciclajeRepository

RADIO_PREDETERMINADO_KM = 5.0


@dataclass(frozen=True)
class PuntoCercano:
    punto: PuntoReciclaje
    distanciaKm: float


class ServicioUbicacion:
    def __init__(self, repositorio: IPuntoReciclajeRepository, proveedorMapas: IProveedorMapas):
        self.repositorio = repositorio
        self.proveedorMapas = proveedorMapas

    def consultarPuntos(self) -> list[PuntoReciclaje]:
        return self.repositorio.obtenerTodos()

    def consultarPunto(self, puntoId: int) -> PuntoReciclaje:
        punto = self.repositorio.buscarPorId(puntoId)
        if punto is None:
            raise EntidadNoEncontrada(f"No existe el punto de reciclaje {puntoId}")
        return punto

    def consultarCercanos(self, ubicacionUsuario: Ubicacion, radioKm: float = RADIO_PREDETERMINADO_KM,
                          categoriaId: int | None = None) -> list[PuntoCercano]:
        """Puntos dentro del radio, del más cercano al más lejano. Lista vacía si no hay ninguno."""
        cercanos = []
        for punto in self.repositorio.obtenerTodos():
            if categoriaId is not None and not punto.aceptaCategoria(categoriaId):
                continue
            distancia = self.proveedorMapas.calcularDistanciaKm(ubicacionUsuario, punto.ubicacion)
            if distancia <= radioKm:
                cercanos.append(PuntoCercano(punto, round(distancia, 2)))
        return sorted(cercanos, key=lambda c: c.distanciaKm)

    def registrarPunto(self, punto: PuntoReciclaje) -> PuntoReciclaje:
        return self.repositorio.guardar(punto)
