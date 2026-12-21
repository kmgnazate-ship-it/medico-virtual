"""Panel /admin/: el administrador agrega, edita o desactiva artículos sin tocar código."""
from django.contrib import admin

from apps.articulos.models import Articulo


@admin.register(Articulo)
class ArticuloAdmin(admin.ModelAdmin):
    list_display = ["titulo", "enfermedad", "sintoma", "tipo", "fuente", "activo"]
    list_filter = ["sintoma", "tipo", "activo"]
    search_fields = ["titulo", "enfermedad", "resumen"]
