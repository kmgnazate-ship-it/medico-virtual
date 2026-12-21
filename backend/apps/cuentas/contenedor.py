"""Raíz de composición de cuentas: único lugar donde se une el servicio con su repositorio."""
from apps.cuentas.repositories import RepositorioUsuariosDjango
from apps.cuentas.services import ServicioCuentas


def construir_servicio_cuentas():
    return ServicioCuentas(RepositorioUsuariosDjango())
