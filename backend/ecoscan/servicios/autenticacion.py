"""ServicioAutenticacion: registro e inicio de sesión. Emitir el token es tarea de la capa API."""
from __future__ import annotations

from ecoscan.dominio.entidades import Administrador, Usuario, UsuarioComun
from ecoscan.dominio.excepciones import ConflictoDatos, CredencialesInvalidas, EntidadNoEncontrada
from ecoscan.puertos.proveedores import IHasheadorClaves
from ecoscan.puertos.repositorios import IUsuarioRepository


class ServicioAutenticacion:
    def __init__(self, repositorio: IUsuarioRepository, hasheador: IHasheadorClaves):
        self.repositorio = repositorio
        self.hasheador = hasheador

    def registrarUsuario(self, nombre: str, correo: str, clave: str, esAdministrador: bool = False) -> Usuario:
        correo = correo.strip().lower()
        if self.repositorio.buscarPorCorreo(correo) is not None:
            raise ConflictoDatos("Ya existe una cuenta con ese correo")
        clase = Administrador if esAdministrador else UsuarioComun
        return self.repositorio.guardar(clase(0, nombre.strip(), correo, self.hasheador.generarHash(clave)))

    def autenticar(self, correo: str, clave: str) -> Usuario:
        usuario = self.repositorio.buscarPorCorreo(correo)
        # Mismo error para correo inexistente y clave errada: no revela qué cuentas existen
        if usuario is None or not self.hasheador.verificar(clave, usuario.claveHash):
            raise CredencialesInvalidas("Correo o clave incorrectos")
        return usuario

    def obtenerUsuario(self, usuarioId: int) -> Usuario:
        usuario = self.repositorio.buscarPorId(usuarioId)
        if usuario is None:
            raise EntidadNoEncontrada("El usuario no existe")
        return usuario
