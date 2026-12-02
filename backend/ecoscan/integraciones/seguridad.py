"""Hash de claves (PBKDF2-SHA256 de la biblioteca estándar) y tokens JWT de sesión."""
from __future__ import annotations

import base64
import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

import jwt

from ecoscan.dominio.entidades import Rol
from ecoscan.dominio.excepciones import CredencialesInvalidas
from ecoscan.puertos.proveedores import IHasheadorClaves


class HasheadorPBKDF2(IHasheadorClaves):
    """Formato: pbkdf2_sha256$iteraciones$sal$hash (base64)."""

    def __init__(self, iteraciones: int = 600_000):
        self.iteraciones = iteraciones

    def generarHash(self, clave: str) -> str:
        sal = secrets.token_bytes(16)
        digest = hashlib.pbkdf2_hmac("sha256", clave.encode(), sal, self.iteraciones)
        return f"pbkdf2_sha256${self.iteraciones}${_b64(sal)}${_b64(digest)}"

    def verificar(self, clave: str, claveHash: str) -> bool:
        try:
            _, iteraciones, sal, esperado = claveHash.split("$")
            digest = hashlib.pbkdf2_hmac("sha256", clave.encode(), base64.b64decode(sal), int(iteraciones))
        except (ValueError, TypeError):
            return False
        return hmac.compare_digest(_b64(digest), esperado)


def _b64(datos: bytes) -> str:
    return base64.b64encode(datos).decode()


class EmisorTokens:
    ALGORITMO = "HS256"

    def __init__(self, claveSecreta: str, minutosVigencia: int = 60):
        self.claveSecreta = claveSecreta
        self.minutosVigencia = minutosVigencia

    def emitir(self, usuarioId: int, rol: Rol) -> str:
        ahora = datetime.now(timezone.utc)
        return jwt.encode({"sub": str(usuarioId), "rol": rol.value, "iat": ahora,
                           "exp": ahora + timedelta(minutes=self.minutosVigencia)},
                          self.claveSecreta, algorithm=self.ALGORITMO)

    def validar(self, token: str) -> int:
        """Devuelve el id del usuario; el rol se relee del repositorio en cada solicitud."""
        try:
            datos = jwt.decode(token, self.claveSecreta, algorithms=[self.ALGORITMO])
            return int(datos["sub"])
        except (jwt.PyJWTError, KeyError, ValueError) as error:
            raise CredencialesInvalidas("Sesión inválida o vencida") from error
