"""Rutas principales.

MAPA DE LA API
  /api/auth/registro/          crear una cuenta
  /api/auth/token/             iniciar sesión (devuelve access y refresh)
  /api/auth/token/refrescar/   pedir un access nuevo con el refresh
  /api/auth/yo/                datos del usuario con sesión
  /api/consultas/              listar (con búsqueda) y crear consultas
  /api/consultas/<id>/         ver, actualizar y eliminar una consulta
  /api/articulos/              biblioteca de artículos médicos (con búsqueda)
  /api/docs/                   documentación OpenAPI (Swagger)
  /admin/                      panel del administrador
"""
from django.contrib import admin
from django.urls import include, path
from django.views.generic import RedirectView
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("apps.cuentas.urls")),
    path("api/consultas/", include("apps.consultas.urls")),
    path("api/articulos/", include("apps.articulos.urls")),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
    path("", RedirectView.as_view(url="/api/docs/")),
]
