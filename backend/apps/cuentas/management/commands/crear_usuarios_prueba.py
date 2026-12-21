"""python manage.py crear_usuarios_prueba -> crea los usuarios de prueba del README.

- paciente / Hestia-Prueba-2026  (usuario normal: solo ve sus consultas)
- admin    / Hestia-Admin-2026   (administrador: ve, edita y elimina todas; entra a /admin/)
Si ya existen, solo restablece su contraseña (con bcrypt).
"""
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

USUARIOS = [
    {"username": "paciente", "email": "paciente@hestia.ec", "password": "Hestia-Prueba-2026", "admin": False},
    {"username": "admin", "email": "admin@hestia.ec", "password": "Hestia-Admin-2026", "admin": True},
]


class Command(BaseCommand):
    help = "Crea (o restablece) los usuarios de prueba documentados en el README."

    def handle(self, *args, **opciones):
        modelo = get_user_model()
        for datos in USUARIOS:
            usuario, creado = modelo.objects.get_or_create(
                username=datos["username"], defaults={"email": datos["email"]}
            )
            usuario.email = datos["email"]
            usuario.is_staff = datos["admin"]
            usuario.is_superuser = datos["admin"]
            usuario.set_password(datos["password"])  # Hash bcrypt.
            usuario.save()
            accion = "creado" if creado else "actualizado"
            self.stdout.write(self.style.SUCCESS(f"Usuario {datos['username']} {accion}."))
