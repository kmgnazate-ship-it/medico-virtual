"""Repositorio real de artículos (ORM de Django sobre PostgreSQL)."""
from django.db.models import Q

from apps.articulos.interfaces import RepositorioArticulos
from apps.articulos.models import Articulo
from apps.nucleo.persistencia import traducir_errores


class RepositorioArticulosDjango(RepositorioArticulos):
    def listar(self, texto=None, sintoma=None, tipo=None):
        with traducir_errores():
            consulta = Articulo.objects.filter(activo=True)
            if texto:
                consulta = consulta.filter(
                    Q(titulo__icontains=texto) | Q(enfermedad__icontains=texto) | Q(resumen__icontains=texto)
                )
            if sintoma:
                consulta = consulta.filter(sintoma=sintoma)
            if tipo:
                consulta = consulta.filter(tipo=tipo)
            return list(consulta)
