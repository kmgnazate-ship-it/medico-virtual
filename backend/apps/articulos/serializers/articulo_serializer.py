from rest_framework import serializers

from apps.articulos.models import Articulo


class ArticuloSerializer(serializers.ModelSerializer):
    tipo_nombre = serializers.CharField(source="get_tipo_display", read_only=True)

    class Meta:
        model = Articulo
        fields = ["id", "titulo", "enfermedad", "sintoma", "resumen", "fuente", "url", "tipo", "tipo_nombre"]
        read_only_fields = fields
