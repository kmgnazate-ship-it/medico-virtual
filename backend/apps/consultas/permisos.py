"""Permisos propios de la API de consultas."""
from rest_framework.permissions import BasePermission


class EsPropietarioOAdministrador(BasePermission):
    """PRIVACIDAD (capa 2 de 3): solo el dueño o un administrador opera sobre una consulta.

    Segunda barrera: si algún día el repositorio devolviera una consulta ajena, esto responde 403.
    """

    def has_object_permission(self, request, view, obj):
        return request.user.is_staff or obj.propietario_id == request.user.id
