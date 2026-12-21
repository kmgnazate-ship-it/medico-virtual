"""Rutas de consultas, montadas bajo /api/consultas/."""
from django.urls import path

from apps.consultas.controllers import ControladorColeccionConsultas, ControladorConsulta

urlpatterns = [
    path("", ControladorColeccionConsultas.as_view(), name="consultas-coleccion"),
    # <uuid:...> solo acepta UUID válidos; cualquier otra cosa responde 404.
    path("<uuid:consulta_id>/", ControladorConsulta.as_view(), name="consultas-detalle"),
]
