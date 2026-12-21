"""Contratos de acceso a datos de consultas.

El servicio solo conoce estos contratos (principio D); lectura y escritura están separadas
en interfaces pequeñas (principio I); en las pruebas se usa un repositorio en memoria (L).

PRIVACIDAD (capa 1 de 3): todas las lecturas reciben al "usuario": solo se ven sus consultas
(el administrador ve todas).
"""
from abc import ABC, abstractmethod


class LectorConsultas(ABC):
    @abstractmethod
    def listar(self, usuario, texto=None, urgencia=None):
        """Consultas visibles para el usuario, filtradas por texto y/o urgencia."""

    @abstractmethod
    def obtener_por_id(self, usuario, consulta_id):
        """La consulta si existe Y el usuario puede verla; si no, None."""


class EscritorConsultas(ABC):
    @abstractmethod
    def crear(self, propietario, datos):
        """Guarda una consulta nueva a nombre del propietario."""

    @abstractmethod
    def actualizar(self, consulta, datos):
        """Aplica los cambios y devuelve la consulta."""

    @abstractmethod
    def eliminar(self, consulta):
        """Borra la consulta."""


class RepositorioConsultas(LectorConsultas, EscritorConsultas, ABC):
    """Contrato completo que necesita el servicio."""
