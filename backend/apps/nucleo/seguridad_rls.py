"""Seguridad a nivel de fila (RLS) en Supabase/PostgreSQL.

Supabase expone las tablas de "public" con una API pública que usa la clave "anon".
Activando RLS SIN políticas, esa clave no puede leer ni escribir nada: todos los datos
pasan obligatoriamente por esta API de Django (JWT + permiso de dueño).
Django no se ve afectado porque se conecta con el usuario dueño de las tablas.
"""
from django.db import connections


def activar_rls_en_todas_las_tablas(sender, using="default", **kwargs):
    conexion = connections[using]
    if conexion.vendor != "postgresql":  # SQLite (pruebas) no conoce RLS.
        return
    with conexion.cursor() as cursor:
        for tabla in conexion.introspection.table_names(cursor):
            cursor.execute(f"ALTER TABLE {conexion.ops.quote_name(tabla)} ENABLE ROW LEVEL SECURITY")
