"""Repositorios sobre base de datos con SQLAlchemy 2 (capa 3 - persistencia).

El mismo código funciona con SQLite (desarrollo local) y PostgreSQL (Render); solo cambia la URL.
Las tablas (clases Fila*) son distintas de las entidades del dominio: cada repositorio traduce
fila -> entidad al leer y entidad -> fila al guardar, así el dominio no depende de SQLAlchemy.
Cada método abre su propia sesión corta, porque FastAPI atiende las peticiones en varios hilos.
"""
from __future__ import annotations

import os
from contextlib import contextmanager
from datetime import date, datetime
from pathlib import Path

from sqlalchemy import Date, DateTime, Float, ForeignKey, Integer, String, UniqueConstraint, create_engine, event, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship, sessionmaker

from ecoscan.dominio.entidades import (
    Administrador,
    CategoriaResiduo,
    CodigoQR,
    CondicionMaterial,
    ConsultaQR,
    HistorialPuntos,
    InstruccionReciclaje,
    MovimientoPuntos,
    Perfil,
    Producto,
    PuntoReciclaje,
    Rol,
    TipoInstruccion,
    Ubicacion,
    Usuario,
    UsuarioComun,
)
from ecoscan.dominio.excepciones import ConflictoDatos
from ecoscan.puertos.repositorios import (
    ICategoriaRepository,
    IConsultaRepository,
    IHistorialPuntosRepository,
    IInstruccionRepository,
    IProductoRepository,
    IPuntoReciclajeRepository,
    IUsuarioRepository,
)

DIR_MIGRACIONES = Path(__file__).parent / "migraciones"
URL_BD_POR_DEFECTO = "sqlite:///ecoscan.db"  # archivo en la carpeta desde donde se arranca


# ---------- Conexión ----------

def urlDesdeEntorno() -> str:
    return os.getenv("ECOSCAN_URL_BD") or URL_BD_POR_DEFECTO


def normalizarUrl(url: str) -> str:
    """Render entrega postgres://... o postgresql://...; SQLAlchemy necesita saber que el driver es psycopg 3."""
    for prefijo in ("postgres://", "postgresql://"):
        if url.startswith(prefijo):
            return "postgresql+psycopg://" + url[len(prefijo):]
    return url


def conectar(url: str) -> sessionmaker:
    url = normalizarUrl(url)
    esSqlite = url.startswith("sqlite")
    motor = create_engine(url, connect_args={"check_same_thread": False} if esSqlite else {})
    if esSqlite:
        # SQLite no revisa las llaves foráneas si no se le pide; así se comporta como PostgreSQL
        event.listen(motor, "connect", lambda conexion, _: conexion.execute("PRAGMA foreign_keys=ON"))
    return sessionmaker(motor, expire_on_commit=False)


def aplicarMigraciones(url: str) -> None:
    """Crea o actualiza las tablas hasta la última migración de Alembic (equivale a `alembic upgrade head`)."""
    from alembic import command
    from alembic.config import Config

    configuracion = Config()
    configuracion.set_main_option("script_location", str(DIR_MIGRACIONES))
    configuracion.attributes["url"] = normalizarUrl(url)
    command.upgrade(configuracion, "head")


# ---------- Tablas ----------

class Base(DeclarativeBase):
    pass


class FilaUsuario(Base):
    __tablename__ = "usuarios"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    nombre: Mapped[str] = mapped_column(String(120))
    correo: Mapped[str] = mapped_column(String(254), unique=True)
    claveHash: Mapped[str] = mapped_column(String(255))
    rol: Mapped[str] = mapped_column(String(20))
    nombreUsuario: Mapped[str] = mapped_column(String(120))
    fechaRegistro: Mapped[date] = mapped_column(Date)


class FilaCategoria(Base):
    __tablename__ = "categorias"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    nombre: Mapped[str] = mapped_column(String(120))
    descripcion: Mapped[str] = mapped_column(String(500))
    colorCaneca: Mapped[str] = mapped_column(String(30))
    condicion: Mapped[str] = mapped_column(String(20))


class FilaProducto(Base):
    """El CodigoQR va en la misma fila: es 1 a 1 con el producto."""
    __tablename__ = "productos"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    nombre: Mapped[str] = mapped_column(String(120))
    descripcion: Mapped[str] = mapped_column(String(500))
    marca: Mapped[str] = mapped_column(String(120))
    materialPrincipal: Mapped[str] = mapped_column(String(120))
    categoriaId: Mapped[int] = mapped_column(ForeignKey("categorias.id"))
    codigoQR: Mapped[str] = mapped_column(String(128), unique=True)
    fechaGeneracionQR: Mapped[date] = mapped_column(Date)
    categoria: Mapped[FilaCategoria] = relationship(lazy="joined")


class FilaInstruccion(Base):
    __tablename__ = "instrucciones"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    productoId: Mapped[int] = mapped_column(ForeignKey("productos.id"), index=True)
    descripcion: Mapped[str] = mapped_column(String(500))
    tipoDisposicion: Mapped[str] = mapped_column(String(20))


class FilaConsulta(Base):
    """Un escaneo. productoId y categoriaId quedan vacíos si el código no estaba registrado."""
    __tablename__ = "consultas"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    usuarioId: Mapped[int] = mapped_column(ForeignKey("usuarios.id"), index=True)
    codigoLeido: Mapped[str] = mapped_column(String(128))
    idOperacion: Mapped[str] = mapped_column(String(64))
    productoId: Mapped[int | None] = mapped_column(ForeignKey("productos.id"))
    categoriaId: Mapped[int | None] = mapped_column(ForeignKey("categorias.id"))
    fechaHora: Mapped[datetime] = mapped_column(DateTime)


class FilaMovimientoPuntos(Base):
    """La restricción única impide acreditar dos veces la misma operación, aunque lleguen dos peticiones a la vez."""
    __tablename__ = "movimientosPuntos"
    __table_args__ = (UniqueConstraint("usuarioId", "idOperacion", name="uq_movimiento_operacion"),)
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    usuarioId: Mapped[int] = mapped_column(ForeignKey("usuarios.id"), index=True)
    cantidad: Mapped[int] = mapped_column(Integer)
    motivo: Mapped[str] = mapped_column(String(120))
    idOperacion: Mapped[str] = mapped_column(String(64))
    productoId: Mapped[int | None] = mapped_column(ForeignKey("productos.id"))
    fechaHora: Mapped[datetime] = mapped_column(DateTime)


class FilaPuntoCategoria(Base):
    """Tabla intermedia: qué categorías recibe cada punto de reciclaje (muchos a muchos)."""
    __tablename__ = "puntoCategoria"
    puntoId: Mapped[int] = mapped_column(ForeignKey("puntosReciclaje.id"), primary_key=True)
    categoriaId: Mapped[int] = mapped_column(ForeignKey("categorias.id"), primary_key=True)


class FilaPuntoReciclaje(Base):
    __tablename__ = "puntosReciclaje"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    nombre: Mapped[str] = mapped_column(String(120))
    direccion: Mapped[str] = mapped_column(String(200))
    latitud: Mapped[float] = mapped_column(Float)
    longitud: Mapped[float] = mapped_column(Float)
    horariosAtencion: Mapped[str] = mapped_column(String(120))
    categorias: Mapped[list[FilaPuntoCategoria]] = relationship(
        lazy="selectin", cascade="all, delete-orphan", order_by=FilaPuntoCategoria.categoriaId)


# ---------- Traducción fila -> entidad ----------

def _aUsuario(fila: FilaUsuario) -> Usuario:
    clase = Administrador if fila.rol == Rol.ADMINISTRADOR.value else UsuarioComun
    return clase(fila.id, fila.nombre, fila.correo, fila.claveHash, Perfil(fila.nombreUsuario, fila.fechaRegistro))


def _aCategoria(fila: FilaCategoria) -> CategoriaResiduo:
    return CategoriaResiduo(fila.id, fila.nombre, fila.descripcion, fila.colorCaneca, CondicionMaterial(fila.condicion))


def _aProducto(fila: FilaProducto) -> Producto:
    return Producto(fila.id, fila.nombre, fila.descripcion, fila.marca, fila.materialPrincipal,
                    _aCategoria(fila.categoria), CodigoQR(fila.codigoQR, fila.fechaGeneracionQR, fila.id))


def _aInstruccion(fila: FilaInstruccion) -> InstruccionReciclaje:
    return InstruccionReciclaje(fila.id, fila.productoId, fila.descripcion, TipoInstruccion(fila.tipoDisposicion))


def _aConsulta(fila: FilaConsulta) -> ConsultaQR:
    return ConsultaQR(fila.usuarioId, fila.codigoLeido, fila.idOperacion, fila.productoId, fila.categoriaId,
                      fila.fechaHora, fila.id)


def _aMovimiento(fila: FilaMovimientoPuntos) -> MovimientoPuntos:
    return MovimientoPuntos(fila.usuarioId, fila.cantidad, fila.motivo, fila.idOperacion, fila.productoId,
                            fila.fechaHora, fila.id)


def _aPunto(fila: FilaPuntoReciclaje) -> PuntoReciclaje:
    return PuntoReciclaje(fila.id, fila.nombre, fila.direccion, Ubicacion(fila.latitud, fila.longitud),
                          fila.horariosAtencion, [c.categoriaId for c in fila.categorias])


# ---------- Repositorios ----------

class _RepositorioSQL:
    def __init__(self, sesiones: sessionmaker):
        self._sesiones = sesiones

    @contextmanager
    def _transaccion(self):
        """Abre una sesión, confirma al salir y traduce las violaciones de unicidad a un error del dominio."""
        try:
            with self._sesiones.begin() as sesion:
                yield sesion
        except IntegrityError as error:
            raise ConflictoDatos("Ya existe un registro con esos datos") from error

    def _insertar(self, fila, entidad):
        with self._transaccion() as sesion:
            sesion.add(fila)
            sesion.flush()  # la base asigna el id
            entidad.id = fila.id
        return entidad

    def _actualizar(self, clase, entidadId: int, **valores) -> None:
        with self._transaccion() as sesion:
            fila = sesion.get(clase, entidadId)
            for columna, valor in valores.items():
                setattr(fila, columna, valor)


class RepositorioUsuarioSQL(_RepositorioSQL, IUsuarioRepository):
    def guardar(self, usuario: Usuario) -> Usuario:
        return self._insertar(FilaUsuario(
            nombre=usuario.nombre, correo=usuario.correo, claveHash=usuario.claveHash,
            rol=usuario.obtenerRol().value, nombreUsuario=usuario.perfil.nombreUsuario,
            fechaRegistro=usuario.perfil.fechaRegistro), usuario)

    def buscarPorCorreo(self, correo: str) -> Usuario | None:
        with self._sesiones() as sesion:
            fila = sesion.scalar(select(FilaUsuario).where(FilaUsuario.correo == correo.strip().lower()))
            return _aUsuario(fila) if fila else None

    def buscarPorId(self, usuarioId: int) -> Usuario | None:
        with self._sesiones() as sesion:
            fila = sesion.get(FilaUsuario, usuarioId)
            return _aUsuario(fila) if fila else None


class RepositorioCategoriaSQL(_RepositorioSQL, ICategoriaRepository):
    def guardar(self, categoria: CategoriaResiduo) -> CategoriaResiduo:
        return self._insertar(FilaCategoria(
            nombre=categoria.nombre, descripcion=categoria.descripcion, colorCaneca=categoria.colorCaneca,
            condicion=categoria.condicion.value), categoria)

    def buscarPorId(self, categoriaId: int) -> CategoriaResiduo | None:
        with self._sesiones() as sesion:
            fila = sesion.get(FilaCategoria, categoriaId)
            return _aCategoria(fila) if fila else None

    def obtenerTodas(self) -> list[CategoriaResiduo]:
        with self._sesiones() as sesion:
            return [_aCategoria(f) for f in sesion.scalars(select(FilaCategoria).order_by(FilaCategoria.id))]


class RepositorioProductoSQL(_RepositorioSQL, IProductoRepository):
    def guardar(self, producto: Producto) -> Producto:
        self._insertar(FilaProducto(
            nombre=producto.nombre, descripcion=producto.descripcion, marca=producto.marca,
            materialPrincipal=producto.materialPrincipal, categoriaId=producto.categoria.id,
            codigoQR=producto.codigoQR.codigo, fechaGeneracionQR=producto.codigoQR.fechaGeneracion), producto)
        producto.codigoQR.id = producto.id
        return producto

    def buscarPorCodigo(self, codigo: str) -> Producto | None:
        with self._sesiones() as sesion:
            fila = sesion.scalar(select(FilaProducto).where(FilaProducto.codigoQR == codigo))
            return _aProducto(fila) if fila else None

    def buscarPorId(self, productoId: int) -> Producto | None:
        with self._sesiones() as sesion:
            fila = sesion.get(FilaProducto, productoId)
            return _aProducto(fila) if fila else None

    def obtenerTodos(self) -> list[Producto]:
        with self._sesiones() as sesion:
            return [_aProducto(f) for f in sesion.scalars(select(FilaProducto).order_by(FilaProducto.id))]

    def actualizar(self, producto: Producto) -> Producto:
        self._actualizar(FilaProducto, producto.id, nombre=producto.nombre, descripcion=producto.descripcion,
                         marca=producto.marca, materialPrincipal=producto.materialPrincipal,
                         categoriaId=producto.categoria.id)
        return producto


class RepositorioInstruccionSQL(_RepositorioSQL, IInstruccionRepository):
    def guardar(self, instruccion: InstruccionReciclaje) -> InstruccionReciclaje:
        return self._insertar(FilaInstruccion(
            productoId=instruccion.productoId, descripcion=instruccion.descripcion,
            tipoDisposicion=instruccion.tipoDisposicion.value), instruccion)

    def obtenerPorProducto(self, productoId: int) -> list[InstruccionReciclaje]:
        with self._sesiones() as sesion:
            consulta = select(FilaInstruccion).where(FilaInstruccion.productoId == productoId).order_by(FilaInstruccion.id)
            return [_aInstruccion(f) for f in sesion.scalars(consulta)]

    def buscarPorId(self, instruccionId: int) -> InstruccionReciclaje | None:
        with self._sesiones() as sesion:
            fila = sesion.get(FilaInstruccion, instruccionId)
            return _aInstruccion(fila) if fila else None

    def actualizar(self, instruccion: InstruccionReciclaje) -> InstruccionReciclaje:
        self._actualizar(FilaInstruccion, instruccion.id, descripcion=instruccion.descripcion,
                         tipoDisposicion=instruccion.tipoDisposicion.value)
        return instruccion


class RepositorioConsultaSQL(_RepositorioSQL, IConsultaRepository):
    def guardar(self, consulta: ConsultaQR) -> ConsultaQR:
        return self._insertar(FilaConsulta(
            usuarioId=consulta.usuarioId, codigoLeido=consulta.codigoLeido, idOperacion=consulta.idOperacion,
            productoId=consulta.productoId, categoriaId=consulta.categoriaId, fechaHora=consulta.fechaHora), consulta)

    def buscarPorUsuario(self, usuarioId: int) -> list[ConsultaQR]:
        with self._sesiones() as sesion:
            consulta = select(FilaConsulta).where(FilaConsulta.usuarioId == usuarioId).order_by(FilaConsulta.id)
            return [_aConsulta(f) for f in sesion.scalars(consulta)]


class RepositorioHistorialPuntosSQL(_RepositorioSQL, IHistorialPuntosRepository):
    def guardar(self, movimiento: MovimientoPuntos) -> MovimientoPuntos:
        return self._insertar(FilaMovimientoPuntos(
            usuarioId=movimiento.usuarioId, cantidad=movimiento.cantidad, motivo=movimiento.motivo,
            idOperacion=movimiento.idOperacion, productoId=movimiento.productoId,
            fechaHora=movimiento.fechaHora), movimiento)

    def buscarPorUsuario(self, usuarioId: int) -> HistorialPuntos:
        with self._sesiones() as sesion:
            consulta = (select(FilaMovimientoPuntos).where(FilaMovimientoPuntos.usuarioId == usuarioId)
                        .order_by(FilaMovimientoPuntos.id))
            return HistorialPuntos(usuarioId, [_aMovimiento(f) for f in sesion.scalars(consulta)])

    def existeOperacion(self, usuarioId: int, idOperacion: str) -> bool:
        with self._sesiones() as sesion:
            return sesion.scalar(select(FilaMovimientoPuntos.id).where(
                FilaMovimientoPuntos.usuarioId == usuarioId,
                FilaMovimientoPuntos.idOperacion == idOperacion).limit(1)) is not None


class RepositorioPuntoReciclajeSQL(_RepositorioSQL, IPuntoReciclajeRepository):
    def guardar(self, punto: PuntoReciclaje) -> PuntoReciclaje:
        return self._insertar(FilaPuntoReciclaje(
            nombre=punto.nombre, direccion=punto.direccion, latitud=punto.ubicacion.latitud,
            longitud=punto.ubicacion.longitud, horariosAtencion=punto.horariosAtencion,
            categorias=[FilaPuntoCategoria(categoriaId=c) for c in punto.categoriasAceptadas]), punto)

    def obtenerTodos(self) -> list[PuntoReciclaje]:
        with self._sesiones() as sesion:
            return [_aPunto(f) for f in sesion.scalars(select(FilaPuntoReciclaje).order_by(FilaPuntoReciclaje.id))]

    def buscarPorId(self, puntoId: int) -> PuntoReciclaje | None:
        with self._sesiones() as sesion:
            fila = sesion.get(FilaPuntoReciclaje, puntoId)
            return _aPunto(fila) if fila else None

    def actualizar(self, punto: PuntoReciclaje) -> PuntoReciclaje:
        self._actualizar(FilaPuntoReciclaje, punto.id, nombre=punto.nombre, direccion=punto.direccion,
                         latitud=punto.ubicacion.latitud, longitud=punto.ubicacion.longitud,
                         horariosAtencion=punto.horariosAtencion,
                         categorias=[FilaPuntoCategoria(categoriaId=c) for c in punto.categoriasAceptadas])
        return punto
