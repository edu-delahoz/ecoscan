"""Composición de dependencias: el único lugar que conoce las implementaciones concretas.

Para pasar a base de datos, se cambian aquí los repositorios en memoria por los de BD.
"""
from __future__ import annotations

import os
from dataclasses import dataclass

from ecoscan.dominio.eventos import ProductoEscaneado, PublicadorEventos
from ecoscan.integraciones.mapas import ProveedorMapasHaversine
from ecoscan.integraciones.seguridad import EmisorTokens, HasheadorPBKDF2
from ecoscan.persistencia import memoria
from ecoscan.persistencia.datos_semilla import cargarDatosSemilla
from ecoscan.servicios.autenticacion import ServicioAutenticacion
from ecoscan.servicios.consultas import ServicioConsultas
from ecoscan.servicios.fachada import EcoScanFacade
from ecoscan.servicios.productos import ServicioProductos
from ecoscan.servicios.puntos import OtorgadorEcoPuntos, ServicioPuntos
from ecoscan.servicios.reciclaje import ServicioReciclaje
from ecoscan.servicios.ubicacion import ServicioUbicacion


@dataclass
class Contenedor:
    servicioAutenticacion: ServicioAutenticacion
    servicioProductos: ServicioProductos
    servicioReciclaje: ServicioReciclaje
    servicioUbicacion: ServicioUbicacion
    servicioPuntos: ServicioPuntos
    servicioConsultas: ServicioConsultas
    fachada: EcoScanFacade
    emisorTokens: EmisorTokens

    @classmethod
    def crear(cls, iteracionesHash: int = 600_000, claveJwt: str | None = None,
              cargarSemilla: bool = True) -> Contenedor:
        categorias, productos = memoria.RepositorioCategoria(), memoria.RepositorioProducto()
        instrucciones, puntosReciclaje = memoria.RepositorioInstruccion(), memoria.RepositorioPuntoReciclaje()
        if cargarSemilla:
            cargarDatosSemilla(categorias, productos, instrucciones, puntosReciclaje)

        servicioProductos = ServicioProductos(productos, categorias)
        servicioReciclaje = ServicioReciclaje(instrucciones)
        servicioPuntos = ServicioPuntos(memoria.RepositorioHistorialPuntos())
        servicioConsultas = ServicioConsultas(memoria.RepositorioConsulta(), categorias)
        servicioAutenticacion = ServicioAutenticacion(memoria.RepositorioUsuario(), HasheadorPBKDF2(iteracionesHash))

        publicador = PublicadorEventos()
        publicador.suscribir(ProductoEscaneado, OtorgadorEcoPuntos(servicioPuntos))

        if cargarSemilla:
            servicioAutenticacion.registrarUsuario(
                "Administrador EcoScan", os.getenv("ECOSCAN_ADMIN_CORREO", "admin@ecoscan.co"),
                os.getenv("ECOSCAN_ADMIN_CLAVE", "Admin123*"), esAdministrador=True)

        return cls(
            servicioAutenticacion=servicioAutenticacion,
            servicioProductos=servicioProductos,
            servicioReciclaje=servicioReciclaje,
            servicioUbicacion=ServicioUbicacion(puntosReciclaje, ProveedorMapasHaversine()),
            servicioPuntos=servicioPuntos,
            servicioConsultas=servicioConsultas,
            fachada=EcoScanFacade(servicioProductos, servicioReciclaje, servicioConsultas, publicador),
            emisorTokens=EmisorTokens(claveJwt or os.getenv("ECOSCAN_CLAVE_JWT") or _claveDesarrollo()),
        )


def _claveDesarrollo() -> str:
    import secrets
    import warnings
    warnings.warn("ECOSCAN_CLAVE_JWT no definida: se usa una clave aleatoria (las sesiones caducan al reiniciar)")
    return secrets.token_urlsafe(32)
