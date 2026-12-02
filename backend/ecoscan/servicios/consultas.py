"""ServicioConsultas: historial de escaneos y progreso ambiental del usuario (HU 4.3.1)."""
from __future__ import annotations

from collections import Counter
from dataclasses import dataclass

from ecoscan.dominio.entidades import ConsultaQR
from ecoscan.puertos.repositorios import ICategoriaRepository, IConsultaRepository


@dataclass(frozen=True)
class ProgresoAmbiental:
    totalEscaneos: int
    productosDistintos: int
    escaneosPorCategoria: dict[str, int]

    @property
    def tieneProgreso(self) -> bool:
        return self.totalEscaneos > 0


class ServicioConsultas:
    def __init__(self, repositorio: IConsultaRepository, repositorioCategorias: ICategoriaRepository):
        self.repositorio = repositorio
        self.repositorioCategorias = repositorioCategorias

    def registrarConsulta(self, consulta: ConsultaQR) -> ConsultaQR:
        return self.repositorio.guardar(consulta)

    def consultarHistorial(self, usuarioId: int) -> list[ConsultaQR]:
        return sorted(self.repositorio.buscarPorUsuario(usuarioId), key=lambda c: c.fechaHora, reverse=True)

    def consultarProgreso(self, usuarioId: int) -> ProgresoAmbiental:
        """Solo cuentan los escaneos de productos registrados."""
        identificadas = [c for c in self.repositorio.buscarPorUsuario(usuarioId) if c.productoId is not None]
        porCategoria = Counter()
        for consulta in identificadas:
            categoria = self.repositorioCategorias.buscarPorId(consulta.categoriaId)
            porCategoria[categoria.nombre if categoria else "Sin categoría"] += 1
        return ProgresoAmbiental(
            totalEscaneos=len(identificadas),
            productosDistintos=len({c.productoId for c in identificadas}),
            escaneosPorCategoria=dict(porCategoria),
        )
