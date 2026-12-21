"""Controladores del CRUD: leen la petición, validan, llaman al servicio y responden.

Sin token válido: 401. Con token: solo las consultas propias (filtro + permiso de dueño).
"""
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import status
from rest_framework.generics import GenericAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.consultas.contenedor import construir_servicio_consultas
from apps.consultas.permisos import EsPropietarioOAdministrador
from apps.consultas.serializers import ConsultaListaSerializer, ConsultaSerializer


class ControladorBaseConsultas(GenericAPIView):
    permission_classes = [IsAuthenticated, EsPropietarioOAdministrador]
    serializer_class = ConsultaSerializer
    fabrica_servicio = staticmethod(construir_servicio_consultas)

    @property
    def servicio(self):
        return self.fabrica_servicio()

    def validar(self, parcial=False):
        """Si los datos son incorrectos DRF responde 400 con el error de cada campo."""
        serializador = self.get_serializer(data=self.request.data, partial=parcial)
        serializador.is_valid(raise_exception=True)
        return serializador.validated_data

    def obtener_consulta(self, consulta_id):
        consulta = self.servicio.obtener(self.request.user, consulta_id)
        self.check_object_permissions(self.request, consulta)
        return consulta


@extend_schema(tags=["Consultas"])
class ControladorColeccionConsultas(ControladorBaseConsultas):
    @extend_schema(
        parameters=[
            OpenApiParameter("search", OpenApiTypes.STR, description="Busca en síntoma, especialidad y notas."),
            OpenApiParameter("urgencia", OpenApiTypes.STR, description="baja, media o alta."),
            OpenApiParameter("page", OpenApiTypes.INT, description="Número de página (20 por página)."),
        ],
        operation_id="consultas_listar",
        responses=ConsultaListaSerializer(many=True),
    )
    def get(self, request):
        """READ: {count, next, previous, results}. La lista no incluye la foto (solo "tiene_foto")."""
        consultas = self.servicio.listar(
            request.user,
            texto=request.query_params.get("search"),
            urgencia=request.query_params.get("urgencia"),
        )
        pagina = self.paginate_queryset(consultas)
        return self.get_paginated_response(ConsultaListaSerializer(pagina, many=True).data)

    def post(self, request):
        """CREATE: 201."""
        consulta = self.servicio.crear(request.user, self.validar())
        return Response(self.get_serializer(consulta).data, status=status.HTTP_201_CREATED)


@extend_schema(tags=["Consultas"])
class ControladorConsulta(ControladorBaseConsultas):
    def get(self, request, consulta_id):
        """READ de una: 200, o 404 si no existe o es de otro usuario."""
        return Response(self.get_serializer(self.obtener_consulta(consulta_id)).data)

    def put(self, request, consulta_id):
        return self._actualizar(consulta_id, parcial=False)

    def patch(self, request, consulta_id):
        return self._actualizar(consulta_id, parcial=True)

    def delete(self, request, consulta_id):
        """DELETE: 204."""
        self.obtener_consulta(consulta_id)
        self.servicio.eliminar(request.user, consulta_id)
        return Response(status=status.HTTP_204_NO_CONTENT)

    def _actualizar(self, consulta_id, parcial):
        consulta = self.obtener_consulta(consulta_id)
        serializador = self.get_serializer(consulta, data=self.request.data, partial=parcial)
        serializador.is_valid(raise_exception=True)
        consulta = self.servicio.actualizar(self.request.user, consulta_id, serializador.validated_data)
        return Response(self.get_serializer(consulta).data)
