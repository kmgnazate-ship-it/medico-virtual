"""Panel /admin/: el administrador puede ver, editar y eliminar consultas de cualquier usuario."""
from django.contrib import admin

from apps.consultas.models import Consulta


@admin.register(Consulta)
class ConsultaAdmin(admin.ModelAdmin):
    list_display = ["sintoma", "urgencia", "es_mayor", "propietario", "creado_en"]
    list_filter = ["urgencia", "es_mayor"]
    search_fields = ["sintoma", "especialidad", "propietario__username"]
