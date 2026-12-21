"""Contrato de acceso a los usuarios (el servicio depende de esto, no del ORM: principio D)."""
from abc import ABC, abstractmethod


class RepositorioUsuarios(ABC):
    @abstractmethod
    def existe_username(self, username):
        """True si ya hay un usuario con ese nombre."""

    @abstractmethod
    def existe_email(self, email):
        """True si ya hay un usuario con ese correo."""

    @abstractmethod
    def crear(self, username, email, password):
        """Crea el usuario (la contraseña se guarda con hash bcrypt) y lo devuelve."""
