"""GET /api/articulos/?search=&sintoma=&tipo= -> biblioteca de artículos (requiere sesión)."""
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.generics import GenericAPIView
from rest_framework.permissions import IsAuthenticated

from apps.articulos.contenedor import construir_servicio_articulos
from apps.articulos.serializers import ArticuloSerializer


@extend_schema(tags=["Artículos"])
class ControladorArticulos(GenericAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = ArticuloSerializer
    fabrica_servicio = staticmethod(construir_servicio_articulos)

    @extend_schema(
        parameters=[
            OpenApiParameter("search", OpenApiTypes.STR, description="Busca en título, enfermedad y resumen."),
            OpenApiParameter("sintoma", OpenApiTypes.STR, description="gripe, estomago, cabeza, fiebre, pecho o abdominal."),
            OpenApiParameter("tipo", OpenApiTypes.STR, description="guia o investigacion."),
        ],
        operation_id="articulos_listar",
    )
    def get(self, request):
        articulos = self.fabrica_servicio().listar(
            texto=request.query_params.get("search"),
            sintoma=request.query_params.get("sintoma"),
            tipo=request.query_params.get("tipo"),
        )
        pagina = self.paginate_queryset(articulos)
        return self.get_paginated_response(self.get_serializer(pagina, many=True).data)
