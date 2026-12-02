"""Proveedor de mapas local: distancia geodésica con la fórmula de Haversine.

Basta para buscar puntos cercanos. Para rutas o tiempos de viaje se integrará un proveedor
externo (p. ej. Google Maps u OpenStreetMap) con otra clase que implemente IProveedorMapas.
"""
from math import asin, cos, radians, sin, sqrt

from ecoscan.dominio.entidades import Ubicacion
from ecoscan.puertos.proveedores import IProveedorMapas

RADIO_TIERRA_KM = 6371.0


class ProveedorMapasHaversine(IProveedorMapas):
    def calcularDistanciaKm(self, origen: Ubicacion, destino: Ubicacion) -> float:
        lat1, lon1, lat2, lon2 = map(radians, (origen.latitud, origen.longitud, destino.latitud, destino.longitud))
        a = sin((lat2 - lat1) / 2) ** 2 + cos(lat1) * cos(lat2) * sin((lon2 - lon1) / 2) ** 2
        return 2 * RADIO_TIERRA_KM * asin(sqrt(a))
