"""DTO de entrada y salida de la API (validación de datos, sección 7.5 punto 3)."""
from __future__ import annotations

from pydantic import BaseModel, EmailStr, Field

from ecoscan.dominio.entidades import TipoInstruccion

Texto = Field(min_length=1, max_length=200)


class RegistroEntrada(BaseModel):
    nombre: str = Field(min_length=2, max_length=100)
    correo: EmailStr
    clave: str = Field(min_length=8, max_length=128)


class SesionEntrada(BaseModel):
    correo: EmailStr
    clave: str = Field(min_length=1, max_length=128)


class SesionSalida(BaseModel):
    token: str
    tipo: str = "bearer"
    rol: str


class EscaneoEntrada(BaseModel):
    codigoLeido: str = Field(max_length=128, description="Texto leído por la cámara; vacío si no detectó nada")
    idOperacion: str = Field(min_length=8, max_length=64, description="UUID generado por la app por cada escaneo")


class ProductoEntrada(BaseModel):
    nombre: str = Texto
    descripcion: str = Field(min_length=1, max_length=500)
    marca: str = Texto
    materialPrincipal: str = Texto
    categoriaId: int = Field(gt=0)
    codigoQR: str = Field(min_length=1, max_length=128)


class ProductoActualizacion(BaseModel):
    nombre: str | None = Field(None, min_length=1, max_length=200)
    descripcion: str | None = Field(None, min_length=1, max_length=500)
    marca: str | None = Field(None, min_length=1, max_length=200)
    materialPrincipal: str | None = Field(None, min_length=1, max_length=200)
    categoriaId: int | None = Field(None, gt=0)


class InstruccionEntrada(BaseModel):
    descripcion: str = Field(min_length=1, max_length=500)
    tipoDisposicion: TipoInstruccion


class InstruccionActualizacion(BaseModel):
    descripcion: str | None = Field(None, min_length=1, max_length=500)
    tipoDisposicion: TipoInstruccion | None = None


class PuntoReciclajeEntrada(BaseModel):
    nombre: str = Texto
    direccion: str = Texto
    latitud: float = Field(ge=-90, le=90)
    longitud: float = Field(ge=-180, le=180)
    horariosAtencion: str = Texto
    categoriasAceptadas: list[int] = Field(default_factory=list)


class PuntoReciclajeActualizacion(BaseModel):
    nombre: str | None = Field(None, min_length=1, max_length=200)
    direccion: str | None = Field(None, min_length=1, max_length=200)
    latitud: float | None = Field(None, ge=-90, le=90)
    longitud: float | None = Field(None, ge=-180, le=180)
    horariosAtencion: str | None = Field(None, min_length=1, max_length=200)
    categoriasAceptadas: list[int] | None = None
