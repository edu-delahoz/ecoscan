"""Punto de entrada de la API. Ejecutar: uv run uvicorn ecoscan.main:app --reload"""
from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from ecoscan.api.rutas import ROUTERS
from ecoscan.contenedor import Contenedor
from ecoscan.dominio import excepciones as ex

_CODIGOS_HTTP = {
    ex.EntidadNoEncontrada: 404,
    ex.ConflictoDatos: 409,
    ex.DatosInvalidos: 422,
    ex.CredencialesInvalidas: 401,
    ex.AccesoDenegado: 403,
}


def crearAplicacion(contenedor: Contenedor | None = None) -> FastAPI:
    @asynccontextmanager
    async def alArrancar(app: FastAPI):
        # Se conecta a la base al arrancar el servidor, no al importar el módulo
        if contenedor is None:
            app.state.contenedor = Contenedor.crear()
        yield

    app = FastAPI(title="EcoScan API", version="0.1.0", lifespan=alArrancar,
                  description="Backend de EcoScan: residuos por QR, puntos de reciclaje y EcoPuntos.")
    app.state.contenedor = contenedor
    app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

    @app.exception_handler(ex.ErrorEcoScan)
    async def manejarErrorNegocio(_: Request, error: ex.ErrorEcoScan):
        codigo = _CODIGOS_HTTP.get(type(error), 400)
        cabeceras = {"WWW-Authenticate": "Bearer"} if codigo == 401 else None
        return JSONResponse(status_code=codigo, content={"detalle": str(error)}, headers=cabeceras)

    @app.get("/salud", tags=["Sistema"])
    def salud():
        return {"estado": "ok"}

    for router in ROUTERS:
        app.include_router(router, prefix="/api/v1")
    return app


app = crearAplicacion()
