"""Rutas de cuentas, montadas bajo /api/auth/."""
from django.urls import path

from apps.cuentas.controllers import ControladorLogin, ControladorRefrescar, ControladorRegistro, ControladorYo

urlpatterns = [
    path("registro/", ControladorRegistro.as_view(), name="registro"),
    path("token/", ControladorLogin.as_view(), name="login"),
    path("token/refrescar/", ControladorRefrescar.as_view(), name="token-refrescar"),
    path("yo/", ControladorYo.as_view(), name="yo"),
]
