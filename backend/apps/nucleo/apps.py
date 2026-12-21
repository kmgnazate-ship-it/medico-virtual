"""Registro del módulo "nucleo" y conexión de la seguridad RLS."""
from django.apps import AppConfig
from django.db.models.signals import post_migrate


class NucleoConfig(AppConfig):
    name = "apps.nucleo"
    verbose_name = "Núcleo compartido"

    def ready(self):
        """Después de cada "migrate" se activa RLS en todas las tablas (ver seguridad_rls.py)."""
        from apps.nucleo.seguridad_rls import activar_rls_en_todas_las_tablas

        post_migrate.connect(
            activar_rls_en_todas_las_tablas, sender=self, dispatch_uid="nucleo_activar_rls"
        )
