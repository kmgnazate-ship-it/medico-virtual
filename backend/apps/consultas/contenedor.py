"""Raíz de composición: único lugar que decide qué repositorio usa el servicio (principio O)."""
from apps.consultas.repositories import RepositorioConsultasDjango
from apps.consultas.services import ServicioConsultas


def construir_servicio_consultas():
    return ServicioConsultas(RepositorioConsultasDjango())
