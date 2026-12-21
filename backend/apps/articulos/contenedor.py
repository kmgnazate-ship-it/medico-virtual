"""Raíz de composición de artículos."""
from apps.articulos.repositories import RepositorioArticulosDjango
from apps.articulos.services import ServicioArticulos


def construir_servicio_articulos():
    return ServicioArticulos(RepositorioArticulosDjango())
