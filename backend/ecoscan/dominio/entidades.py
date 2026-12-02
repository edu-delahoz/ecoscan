"""Entidades del dominio de EcoScan (modelo conceptual y diagrama de clases, secciones 2.2 y 4.2)."""
from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import date, datetime
from enum import Enum


class CondicionMaterial(str, Enum):
    RECICLABLE = "RECICLABLE"
    REUTILIZABLE = "REUTILIZABLE"
    COMPOSTABLE = "COMPOSTABLE"
    NO_APROVECHABLE = "NO_APROVECHABLE"


class TipoInstruccion(str, Enum):
    DISPOSICION = "DISPOSICION"  # cómo y dónde desecharlo
    PREPARACION = "PREPARACION"  # qué hacer antes de desecharlo


class Rol(str, Enum):
    USUARIO = "USUARIO"
    ADMINISTRADOR = "ADMINISTRADOR"


@dataclass(frozen=True)
class Ubicacion:
    latitud: float
    longitud: float


@dataclass
class CategoriaResiduo:
    id: int
    nombre: str
    descripcion: str
    colorCaneca: str
    condicion: CondicionMaterial

    def clasificarResiduo(self) -> str:
        return f"{self.nombre} ({self.condicion.value.lower()}) - caneca {self.colorCaneca.lower()}"

    def obtenerDescripcion(self) -> str:
        return self.descripcion


@dataclass
class InstruccionReciclaje:
    id: int
    productoId: int
    descripcion: str
    tipoDisposicion: TipoInstruccion

    def consultarInstrucciones(self) -> str:
        return self.descripcion

    def actualizarInstruccion(self, descripcion: str | None = None,
                              tipoDisposicion: TipoInstruccion | None = None) -> None:
        if descripcion is not None:
            self.descripcion = descripcion
        if tipoDisposicion is not None:
            self.tipoDisposicion = tipoDisposicion


@dataclass
class CodigoQR:
    codigo: str
    fechaGeneracion: date = field(default_factory=date.today)
    id: int = 0

    def validarCodigo(self) -> bool:
        return bool(self.codigo) and self.codigo == self.codigo.strip() and len(self.codigo) <= 128


@dataclass
class Producto:
    id: int
    nombre: str
    descripcion: str
    marca: str
    materialPrincipal: str
    categoria: CategoriaResiduo
    codigoQR: CodigoQR

    def obtenerInformacion(self) -> str:
        return f"{self.nombre} ({self.marca}) - {self.descripcion}"

    def actualizarInformacion(self, **cambios) -> None:
        for atributo, valor in cambios.items():
            if valor is not None:
                setattr(self, atributo, valor)


@dataclass
class Perfil:
    nombreUsuario: str
    fechaRegistro: date = field(default_factory=date.today)

    def consultarDatos(self) -> str:
        return f"{self.nombreUsuario} (desde {self.fechaRegistro.isoformat()})"


@dataclass
class Usuario(ABC):
    """Clase abstracta: UsuarioComun y Administrador especializan obtenerRol() (polimorfismo)."""
    id: int
    nombre: str
    correo: str
    claveHash: str
    perfil: Perfil = None  # type: ignore[assignment]

    def __post_init__(self) -> None:
        if self.perfil is None:
            self.perfil = Perfil(nombreUsuario=self.nombre)

    @abstractmethod
    def obtenerRol(self) -> Rol: ...

    def esAdministrador(self) -> bool:
        return self.obtenerRol() is Rol.ADMINISTRADOR


@dataclass
class UsuarioComun(Usuario):
    def obtenerRol(self) -> Rol:
        return Rol.USUARIO


@dataclass
class Administrador(Usuario):
    def obtenerRol(self) -> Rol:
        return Rol.ADMINISTRADOR


@dataclass
class PuntoReciclaje:
    id: int
    nombre: str
    direccion: str
    ubicacion: Ubicacion
    horariosAtencion: str
    categoriasAceptadas: list[int] = field(default_factory=list)

    def aceptaCategoria(self, categoriaId: int) -> bool:
        return categoriaId in self.categoriasAceptadas


@dataclass
class ConsultaQR:
    """Registro de un escaneo (entidad «Escaneo» del modelo conceptual)."""
    usuarioId: int
    codigoLeido: str
    idOperacion: str
    productoId: int | None
    categoriaId: int | None
    fechaHora: datetime = field(default_factory=datetime.now)
    id: int = 0


@dataclass
class MovimientoPuntos:
    usuarioId: int
    cantidad: int
    motivo: str
    idOperacion: str
    productoId: int | None = None
    fechaHora: datetime = field(default_factory=datetime.now)
    id: int = 0


@dataclass
class HistorialPuntos:
    usuarioId: int
    movimientos: list[MovimientoPuntos] = field(default_factory=list)

    @property
    def saldo(self) -> int:
        return sum(m.cantidad for m in self.movimientos)
