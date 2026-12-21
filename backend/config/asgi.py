"""Punto de entrada ASGI (no se usa en este proyecto, se deja por compatibilidad)."""
import os

from django.core.asgi import get_asgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
application = get_asgi_application()
