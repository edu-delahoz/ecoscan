"""Controladores REST (ControladorAPI del diagrama), divididos por funcionalidad para no caer en «God class»."""
from __future__ import annotations

from dataclasses import asdict
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from ecoscan.api import esquemas as e
from ecoscan.contenedor import Contenedor
from ecoscan.dominio.entidades import PuntoReciclaje, Ubicacion, Usuario
from ecoscan.dominio.excepciones import AccesoDenegado, CredencialesInvalidas
from ecoscan.servicios.productos import DatosProducto

# --- Dependencias ---

def contenedor(request: Request) -> Contenedor:
    return request.app.state.contenedor


_bearer = HTTPBearer(auto_error=False)
C = Annotated[Contenedor, Depends(contenedor)]


def usuarioActual(c: C, credenciales: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)]) -> Usuario:
    if credenciales is None:
        raise CredencialesInvalidas("Debes iniciar sesión")
    try:
        return c.servicioAutenticacion.obtenerUsuario(c.emisorTokens.validar(credenciales.credentials))
    except Exception as error:
        raise CredencialesInvalidas("Sesión inválida o vencida") from error


def administradorActual(usuario: Annotated[Usuario, Depends(usuarioActual)]) -> Usuario:
    if not usuario.esAdministrador():
        raise AccesoDenegado("Solo un administrador puede realizar esta operación")
    return usuario


U = Annotated[Usuario, Depends(usuarioActual)]
Admin = Annotated[Usuario, Depends(administradorActual)]
Lat = Annotated[float, Query(ge=-90, le=90)]
Lon = Annotated[float, Query(ge=-180, le=180)]
Radio = Annotated[float, Query(gt=0, le=50)]


def _punto(p: PuntoReciclaje, distanciaKm: float | None = None) -> dict:
    datos = {"id": p.id, "nombre": p.nombre, "direccion": p.direccion, "latitud": p.ubicacion.latitud,
             "longitud": p.ubicacion.longitud, "horariosAtencion": p.horariosAtencion,
             "categoriasAceptadas": p.categoriasAceptadas}
    if distanciaKm is not None:
        datos["distanciaKm"] = distanciaKm
    return datos


def _instruccion(i) -> dict:
    return {"id": i.id, "productoId": i.productoId, "descripcion": i.descripcion,
            "tipoDisposicion": i.tipoDisposicion.value}


def _producto(p) -> dict:
    return {"id": p.id, "nombre": p.nombre, "descripcion": p.descripcion, "marca": p.marca,
            "materialPrincipal": p.materialPrincipal, "categoriaId": p.categoria.id, "codigoQR": p.codigoQR.codigo}


# --- Autenticación ---
auth = APIRouter(prefix="/auth", tags=["Autenticación"])


@auth.post("/registro", status_code=201)
def registrar(datos: e.RegistroEntrada, c: C):
    usuario = c.servicioAutenticacion.registrarUsuario(datos.nombre, datos.correo, datos.clave)
    return {"id": usuario.id, "nombre": usuario.nombre, "correo": usuario.correo, "rol": usuario.obtenerRol().value}


@auth.post("/sesion", response_model=e.SesionSalida)
def iniciarSesion(datos: e.SesionEntrada, c: C):
    usuario = c.servicioAutenticacion.autenticar(datos.correo, datos.clave)
    rol = usuario.obtenerRol()
    return e.SesionSalida(token=c.emisorTokens.emitir(usuario.id, rol), rol=rol.value)


# --- Productos y escaneo (épicas 1 y 2) ---
productos = APIRouter(tags=["Productos y escaneo"])


@productos.post("/escaneos")
def escanear(datos: e.EscaneoEntrada, c: C, usuario: U):
    resultado = c.fachada.escanearCodigo(usuario.id, datos.codigoLeido, datos.idOperacion)
    return {"estado": resultado.estado, "mensaje": resultado.mensaje,
            "ficha": asdict(resultado.ficha) if resultado.ficha else None,
            "puntosOtorgados": resultado.puntosOtorgados}


@productos.get("/productos/codigo/{codigoQR}")
def consultarProducto(codigoQR: str, c: C):
    ficha = c.fachada.obtenerFicha(codigoQR)
    if ficha is None:
        from ecoscan.dominio.excepciones import EntidadNoEncontrada
        raise EntidadNoEncontrada("El producto no está registrado en EcoScan")
    return asdict(ficha)


@productos.get("/productos/{productoId}")
def consultarProductoPorId(productoId: int, c: C):
    return asdict(c.fachada.obtenerFichaPorId(productoId))


@productos.get("/productos/{productoId}/instrucciones")
def obtenerInstrucciones(productoId: int, c: C):
    c.servicioProductos.consultarPorId(productoId)
    return [_instruccion(i) for i in c.servicioReciclaje.obtenerInstrucciones(productoId)]


@productos.get("/productos/{productoId}/puntos-reciclaje")
def puntosParaProducto(productoId: int, latitud: Lat, longitud: Lon, c: C, radioKm: Radio = 5):
    producto = c.servicioProductos.consultarPorId(productoId)
    cercanos = c.servicioUbicacion.consultarCercanos(Ubicacion(latitud, longitud), radioKm, producto.categoria.id)
    return [_punto(x.punto, x.distanciaKm) for x in cercanos]


@productos.get("/categorias")
def listarCategorias(c: C):
    return [{"id": x.id, "nombre": x.nombre, "descripcion": x.descripcion, "colorCaneca": x.colorCaneca,
             "condicion": x.condicion.value} for x in c.servicioProductos.listarCategorias()]


# --- Puntos de reciclaje (épica 3) ---
puntos = APIRouter(prefix="/puntos-reciclaje", tags=["Puntos de reciclaje"])


@puntos.get("")
def obtenerPuntosReciclaje(c: C):
    return [_punto(p) for p in c.servicioUbicacion.consultarPuntos()]


@puntos.get("/cercanos")
def obtenerPuntosCercanos(latitud: Lat, longitud: Lon, c: C, radioKm: Radio = 5):
    return [_punto(x.punto, x.distanciaKm)
            for x in c.servicioUbicacion.consultarCercanos(Ubicacion(latitud, longitud), radioKm)]


@puntos.get("/{puntoId}")
def consultarPunto(puntoId: int, c: C):
    return _punto(c.servicioUbicacion.consultarPunto(puntoId))


# --- Perfil y EcoPuntos (épica 4) ---
perfil = APIRouter(prefix="/perfil", tags=["Perfil y EcoPuntos"])


@perfil.get("")
def consultarPerfil(usuario: U, c: C):
    return {"id": usuario.id, "nombre": usuario.nombre, "correo": usuario.correo,
            "rol": usuario.obtenerRol().value, "fechaRegistro": usuario.perfil.fechaRegistro.isoformat(),
            "ecoPuntos": c.servicioPuntos.consultarSaldo(usuario.id)}


@perfil.get("/ecopuntos")
def consultarEcoPuntos(usuario: U, c: C):
    historial = c.servicioPuntos.consultarHistorial(usuario.id)
    return {"saldo": historial.saldo, "movimientos": [
        {"cantidad": m.cantidad, "motivo": m.motivo, "productoId": m.productoId, "fechaHora": m.fechaHora.isoformat()}
        for m in sorted(historial.movimientos, key=lambda m: m.fechaHora, reverse=True)]}


@perfil.get("/progreso")
def consultarProgreso(usuario: U, c: C):
    progreso = c.servicioConsultas.consultarProgreso(usuario.id)
    return {**asdict(progreso), "tieneProgreso": progreso.tieneProgreso,
            "mensaje": None if progreso.tieneProgreso else "Aún no registras progreso"}


@perfil.get("/historial")
def consultarHistorial(usuario: U, c: C):
    return [{"codigoLeido": h.codigoLeido, "productoId": h.productoId, "fechaHora": h.fechaHora.isoformat()}
            for h in c.servicioConsultas.consultarHistorial(usuario.id)]


# --- Administración (solo rol ADMINISTRADOR) ---
admin = APIRouter(prefix="/admin", tags=["Administración"])


@admin.get("/productos")
def listarProductos(c: C, _: Admin, busqueda: Annotated[str | None, Query(max_length=128)] = None):
    return [_producto(p) for p in c.servicioProductos.listarProductos(busqueda)]


@admin.post("/productos", status_code=201)
def registrarProducto(datos: e.ProductoEntrada, c: C, _: Admin):
    return _producto(c.servicioProductos.registrarProducto(DatosProducto(**datos.model_dump())))


@admin.put("/productos/{productoId}")
def actualizarProducto(productoId: int, datos: e.ProductoActualizacion, c: C, _: Admin):
    return _producto(c.servicioProductos.actualizarProducto(productoId, **datos.model_dump()))


@admin.post("/productos/{productoId}/instrucciones", status_code=201)
def registrarInstruccion(productoId: int, datos: e.InstruccionEntrada, c: C, _: Admin):
    c.servicioProductos.consultarPorId(productoId)
    return _instruccion(c.servicioReciclaje.registrarInstruccion(productoId, datos.descripcion, datos.tipoDisposicion))


@admin.put("/instrucciones/{instruccionId}")
def actualizarInstruccion(instruccionId: int, datos: e.InstruccionActualizacion, c: C, _: Admin):
    return _instruccion(c.servicioReciclaje.actualizarInstruccion(instruccionId, **datos.model_dump()))


@admin.post("/puntos-reciclaje", status_code=201)
def registrarPuntoReciclaje(datos: e.PuntoReciclajeEntrada, c: C, _: Admin):
    punto = PuntoReciclaje(0, datos.nombre, datos.direccion, Ubicacion(datos.latitud, datos.longitud),
                           datos.horariosAtencion, datos.categoriasAceptadas)
    return _punto(c.servicioUbicacion.registrarPunto(punto))


@admin.put("/puntos-reciclaje/{puntoId}")
def actualizarPuntoReciclaje(puntoId: int, datos: e.PuntoReciclajeActualizacion, c: C, _: Admin):
    return _punto(c.servicioUbicacion.actualizarPunto(puntoId, **datos.model_dump()))


ROUTERS = [auth, productos, puntos, perfil, admin]
