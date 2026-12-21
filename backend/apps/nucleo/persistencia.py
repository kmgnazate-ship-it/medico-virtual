"""Traducción de errores técnicos de la base de datos."""
from contextlib import contextmanager

from django.db import Error as ErrorBaseDatos

from apps.nucleo.excepciones import ErrorPersistencia


@contextmanager
def traducir_errores():
    """Convierte un fallo técnico (PostgreSQL caído) en ErrorPersistencia (503).

    Así las capas superiores no conocen los errores internos de PostgreSQL.
    """
    try:
        yield
    except ErrorBaseDatos as error:
        raise ErrorPersistencia() from error
