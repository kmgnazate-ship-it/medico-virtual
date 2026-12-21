"""Contrato de lectura de artículos (el servicio depende de esto, no del ORM: principio D)."""
from abc import ABC, abstractmethod


class RepositorioArticulos(ABC):
    @abstractmethod
    def listar(self, texto=None, sintoma=None, tipo=None):
        """Artículos activos filtrados por texto, síntoma y/o tipo."""
