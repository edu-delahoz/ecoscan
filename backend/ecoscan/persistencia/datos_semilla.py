"""Datos de ejemplo para desarrollo y pruebas (catálogo, instrucciones y puntos en Medellín).

Los puntos de reciclaje son ficticios, con coordenadas aproximadas de barrios de Medellín.
Categorías según el código de colores nacional (Resolución 2184 de 2019): blanca, verde y negra.
"""
from ecoscan.dominio.entidades import (
    CategoriaResiduo,
    CodigoQR,
    CondicionMaterial,
    InstruccionReciclaje,
    Producto,
    PuntoReciclaje,
    TipoInstruccion,
    Ubicacion,
)
from ecoscan.puertos.repositorios import (
    ICategoriaRepository,
    IInstruccionRepository,
    IProductoRepository,
    IPuntoReciclajeRepository,
)

D, P = TipoInstruccion.DISPOSICION, TipoInstruccion.PREPARACION


def cargarDatosSemilla(categorias: ICategoriaRepository, productos: IProductoRepository,
                       instrucciones: IInstruccionRepository, puntosReciclaje: IPuntoReciclajeRepository) -> None:
    aprovechables = categorias.guardar(CategoriaResiduo(
        0, "Aprovechables", "Plástico, vidrio, metales, papel y cartón limpios y secos.",
        "Blanca", CondicionMaterial.RECICLABLE))
    reutilizables = categorias.guardar(CategoriaResiduo(
        0, "Aprovechables reutilizables", "Envases que pueden tener un segundo uso antes de reciclarse.",
        "Blanca", CondicionMaterial.REUTILIZABLE))
    organicos = categorias.guardar(CategoriaResiduo(
        0, "Orgánicos aprovechables", "Restos de comida y residuos agrícolas.",
        "Verde", CondicionMaterial.COMPOSTABLE))
    categorias.guardar(CategoriaResiduo(
        0, "No aprovechables", "Papel higiénico, servilletas, papeles metalizados y contaminados.",
        "Negra", CondicionMaterial.NO_APROVECHABLE))

    catalogo = [
        ("QR-001", "Botella plástica PET", "Botella de bebida de 600 ml", "Genérica", "PET", aprovechables, [
            (D, "Deposítala en la caneca blanca."),
            (P, "Vacíala, enjuágala y aplástala."),
            (P, "Separa la tapa y deposítala también en la caneca blanca."),
        ]),
        ("QR-002", "Frasco de vidrio", "Frasco de conservas de 250 ml", "Genérica", "Vidrio", reutilizables, [
            (D, "Si no lo reutilizas, deposítalo en la caneca blanca sin romperlo."),
            (P, "Retira restos de alimento y la etiqueta si es posible."),
        ]),
        ("QR-003", "Empaque compostable de café", "Bolsa de café de fibra vegetal", "Genérica",
         "Fibra vegetal", organicos, [
            (D, "Deposítalo en la caneca verde junto con el café usado."),
        ]),
    ]
    for codigo, nombre, descripcion, marca, material, categoria, pasos in catalogo:
        producto = productos.guardar(Producto(0, nombre, descripcion, marca, material, categoria, CodigoQR(codigo)))
        for tipo, texto in pasos:
            instrucciones.guardar(InstruccionReciclaje(0, producto.id, texto, tipo))

    for nombre, direccion, lat, lon, horario, aceptadas in [
        ("Punto Limpio Laureles", "Circular 1 # 70-10", 6.2455, -75.5900, "L-S 8:00-18:00",
         [aprovechables.id, reutilizables.id]),
        ("Estación de Reciclaje El Poblado", "Cra 43A # 10-50", 6.2088, -75.5674, "L-V 7:00-17:00",
         [aprovechables.id, reutilizables.id, organicos.id]),
        ("Centro de Acopio Robledo", "Cl 65 # 88-20", 6.2785, -75.5940, "L-V 8:00-16:00",
         [aprovechables.id]),
    ]:
        puntosReciclaje.guardar(PuntoReciclaje(0, nombre, direccion, Ubicacion(lat, lon), horario, aceptadas))
