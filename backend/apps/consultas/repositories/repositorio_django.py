"""Repositorio real: única capa de consultas que toca la base (ORM de Django sobre PostgreSQL)."""
from django.db.models import Q

from apps.consultas.interfaces import RepositorioConsultas
from apps.consultas.models import Consulta
from apps.nucleo.persistencia import traducir_errores


def _visibles_para(usuario):
    """PRIVACIDAD: el usuario normal solo ve lo suyo; el administrador (is_staff) ve todo."""
    if usuario.is_staff:
        return Consulta.objects.all()
    return Consulta.objects.filter(propietario=usuario)


class RepositorioConsultasDjango(RepositorioConsultas):
    def listar(self, usuario, texto=None, urgencia=None):
        with traducir_errores():
            consulta = _visibles_para(usuario)
            if texto:
                consulta = consulta.filter(
                    Q(sintoma__icontains=texto) | Q(especialidad__icontains=texto) | Q(notas__icontains=texto)
                )
            if urgencia:
                consulta = consulta.filter(urgencia=urgencia)
            return list(consulta)

    def obtener_por_id(self, usuario, consulta_id):
        with traducir_errores():
            return _visibles_para(usuario).filter(id=consulta_id).first()

    def crear(self, propietario, datos):
        with traducir_errores():
            return Consulta.objects.create(propietario=propietario, **datos)

    def actualizar(self, consulta, datos):
        with traducir_errores():
            for campo, valor in datos.items():
                setattr(consulta, campo, valor)
            consulta.save()
            return consulta

    def eliminar(self, consulta):
        with traducir_errores():
            consulta.delete()
