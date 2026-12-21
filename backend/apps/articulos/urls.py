from django.urls import path

from apps.articulos.controllers import ControladorArticulos

urlpatterns = [path("", ControladorArticulos.as_view(), name="articulos")]
