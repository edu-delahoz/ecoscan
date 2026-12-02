"""ServicioProductos: consulta y administración del catálogo (GRASP Creator: crea los Producto)."""
from __future__ import annotations

from dataclasses import dataclass

from ecoscan.dominio.entidades import CategoriaResiduo, CodigoQR, Producto
from ecoscan.dominio.excepciones import ConflictoDatos, DatosInvalidos, EntidadNoEncontrada
from ecoscan.puertos.repositorios import ICategoriaRepository, IProductoRepository


@dataclass
class DatosProducto:
    nombre: str
    descripcion: str
    marca: str
    materialPrincipal: str
    categoriaId: int
    codigoQR: str


class ServicioProductos:
    def __init__(self, repositorio: IProductoRepository, repositorioCategorias: ICategoriaRepository):
        self.repositorio = repositorio
        self.repositorioCategorias = repositorioCategorias

    def consultarPorCodigoQR(self, codigoQR: str) -> Producto | None:
        """Devuelve None si el código no está registrado (UT-02): no es un error."""
        return self.repositorio.buscarPorCodigo(codigoQR.strip())

    def consultarPorId(self, productoId: int) -> Producto:
        producto = self.repositorio.buscarPorId(productoId)
        if producto is None:
            raise EntidadNoEncontrada(f"No existe el producto {productoId}")
        return producto

    def listarProductos(self, busqueda: str | None = None) -> list[Producto]:
        """Catálogo para el panel; la búsqueda filtra por parte del nombre o por el código QR exacto."""
        productos = self.repositorio.obtenerTodos()
        texto = (busqueda or "").strip().lower()
        if not texto:
            return productos
        return [p for p in productos if texto in p.nombre.lower() or p.codigoQR.codigo.lower() == texto]

    def listarCategorias(self) -> list[CategoriaResiduo]:
        return self.repositorioCategorias.obtenerTodas()

    def registrarProducto(self, datos: DatosProducto) -> Producto:
        codigo = CodigoQR(datos.codigoQR.strip())
        if not codigo.validarCodigo():
            raise DatosInvalidos("El código QR no es válido")
        if self.repositorio.buscarPorCodigo(codigo.codigo) is not None:
            raise ConflictoDatos(f"El código {codigo.codigo} ya está asociado a otro producto")
        producto = Producto(
            id=0, nombre=datos.nombre, descripcion=datos.descripcion, marca=datos.marca,
            materialPrincipal=datos.materialPrincipal, categoria=self._categoria(datos.categoriaId), codigoQR=codigo,
        )
        return self.repositorio.guardar(producto)

    def actualizarProducto(self, productoId: int, nombre: str | None = None, descripcion: str | None = None,
                           marca: str | None = None, materialPrincipal: str | None = None,
                           categoriaId: int | None = None) -> Producto:
        producto = self.consultarPorId(productoId)
        categoria = self._categoria(categoriaId) if categoriaId is not None else None
        producto.actualizarInformacion(nombre=nombre, descripcion=descripcion, marca=marca,
                                       materialPrincipal=materialPrincipal, categoria=categoria)
        return self.repositorio.actualizar(producto)

    def _categoria(self, categoriaId: int):
        categoria = self.repositorioCategorias.buscarPorId(categoriaId)
        if categoria is None:
            raise EntidadNoEncontrada(f"No existe la categoría de residuo {categoriaId}")
        return categoria
