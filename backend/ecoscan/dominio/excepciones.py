"""Errores de negocio. La capa API los traduce a códigos HTTP; el dominio no conoce HTTP."""


class ErrorEcoScan(Exception):
    pass


class EntidadNoEncontrada(ErrorEcoScan):
    pass


class ConflictoDatos(ErrorEcoScan):
    pass


class DatosInvalidos(ErrorEcoScan):
    pass


class CredencialesInvalidas(ErrorEcoScan):
    pass


class AccesoDenegado(ErrorEcoScan):
    pass
