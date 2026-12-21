"""Repositorio real de usuarios: única clase de cuentas que toca la base de datos."""
from django.contrib.auth import get_user_model

from apps.cuentas.interfaces import RepositorioUsuarios
from apps.nucleo.persistencia import traducir_errores


class RepositorioUsuariosDjango(RepositorioUsuarios):
    def __init__(self):
        self._modelo = get_user_model()

    def existe_username(self, username):
        with traducir_errores():
            return self._modelo.objects.filter(username__iexact=username).exists()

    def existe_email(self, email):
        with traducir_errores():
            return self._modelo.objects.filter(email__iexact=email).exists()

    def crear(self, username, email, password):
        with traducir_errores():
            # create_user aplica el hash del primer PASSWORD_HASHERS (bcrypt): nunca texto plano.
            return self._modelo.objects.create_user(username=username, email=email, password=password)
