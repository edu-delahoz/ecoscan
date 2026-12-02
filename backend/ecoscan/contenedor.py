"""Composición de dependencias: el único lugar que conoce las implementaciones concretas.

La base de datos se elige con ECOSCAN_URL_BD (por defecto un archivo SQLite local; en Render, su PostgreSQL).
Con urlBD="memoria" se usan los repositorios en memoria (pruebas rápidas, nada se guarda).
"""
from __future__ import annotations

import os
from dataclasses import dataclass

from ecoscan.dominio.eventos import ProductoEscaneado, PublicadorEventos
from ecoscan.integraciones.mapas import ProveedorMapasHaversine
from ecoscan.integraciones.seguridad import EmisorTokens, HasheadorPBKDF2
from ecoscan.persistencia import memoria, sql
from ecoscan.persistencia.datos_semilla import cargarDatosSemilla
from ecoscan.servicios.autenticacion import ServicioAutenticacion
from ecoscan.servicios.consultas import ServicioConsultas
from ecoscan.servicios.fachada import EcoScanFacade
from ecoscan.servicios.productos import ServicioProductos
from ecoscan.servicios.puntos import OtorgadorEcoPuntos, ServicioPuntos
from ecoscan.servicios.reciclaje import ServicioReciclaje
from ecoscan.servicios.ubicacion import ServicioUbicacion

URL_BD_POR_DEFECTO = sql.URL_BD_POR_DEFECTO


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
              cargarSemilla: bool = True, urlBD: str | None = None) -> Contenedor:
        urlBD = urlBD or sql.urlDesdeEntorno()
        if urlBD == "memoria":
            usuarios, categorias, productos = (memoria.RepositorioUsuario(), memoria.RepositorioCategoria(),
                                               memoria.RepositorioProducto())
            instrucciones, consultas = memoria.RepositorioInstruccion(), memoria.RepositorioConsulta()
            historial, puntosReciclaje = memoria.RepositorioHistorialPuntos(), memoria.RepositorioPuntoReciclaje()
        else:
            sql.aplicarMigraciones(urlBD)
            sesiones = sql.conectar(urlBD)
            usuarios, categorias, productos = (sql.RepositorioUsuarioSQL(sesiones), sql.RepositorioCategoriaSQL(sesiones),
                                               sql.RepositorioProductoSQL(sesiones))
            instrucciones, consultas = sql.RepositorioInstruccionSQL(sesiones), sql.RepositorioConsultaSQL(sesiones)
            historial = sql.RepositorioHistorialPuntosSQL(sesiones)
            puntosReciclaje = sql.RepositorioPuntoReciclajeSQL(sesiones)

        # La semilla solo entra en una base vacía: al reiniciar no se duplica el catálogo
        if cargarSemilla and not categorias.obtenerTodas():
            cargarDatosSemilla(categorias, productos, instrucciones, puntosReciclaje)

        servicioProductos = ServicioProductos(productos, categorias)
        servicioReciclaje = ServicioReciclaje(instrucciones)
        servicioPuntos = ServicioPuntos(historial)
        servicioConsultas = ServicioConsultas(consultas, categorias)
        servicioAutenticacion = ServicioAutenticacion(usuarios, HasheadorPBKDF2(iteracionesHash))

        publicador = PublicadorEventos()
        publicador.suscribir(ProductoEscaneado, OtorgadorEcoPuntos(servicioPuntos))

        correoAdmin = os.getenv("ECOSCAN_ADMIN_CORREO", "admin@ecoscan.co")
        if cargarSemilla and usuarios.buscarPorCorreo(correoAdmin) is None:
            servicioAutenticacion.registrarUsuario(
                "Administrador EcoScan", correoAdmin, os.getenv("ECOSCAN_ADMIN_CLAVE", "Admin123*"),
                esAdministrador=True)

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
