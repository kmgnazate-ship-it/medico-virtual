"""Convierte los errores del negocio en respuestas HTTP con JSON (configurado en settings.py)."""
from rest_framework import status
from rest_framework.exceptions import Throttled
from rest_framework.response import Response
from rest_framework.views import exception_handler as manejador_por_defecto

from apps.nucleo.excepciones import Conflicto, ErrorPersistencia, ErrorValidacion, NoEncontrado

# Para añadir un error nuevo solo se agrega una línea (principio O de SOLID).
CODIGOS_HTTP = [
    (NoEncontrado, status.HTTP_404_NOT_FOUND),
    (Conflicto, status.HTTP_409_CONFLICT),
    (ErrorPersistencia, status.HTTP_503_SERVICE_UNAVAILABLE),
]


def manejar_errores(error, contexto):
    # Bloqueo temporal por demasiados intentos: mensaje claro en español.
    if isinstance(error, Throttled):
        segundos = int(error.wait or 60)
        return Response(
            {"detail": f"Demasiados intentos. Tu acceso está bloqueado por {segundos} segundos."},
            status=status.HTTP_429_TOO_MANY_REQUESTS,
        )

    # Errores que DRF ya sabe tratar (401, 403, 400 del serializador).
    respuesta = manejador_por_defecto(error, contexto)
    if respuesta is not None:
        return respuesta

    if isinstance(error, ErrorValidacion):
        return Response(error.campos, status=status.HTTP_400_BAD_REQUEST)

    for tipo_error, codigo in CODIGOS_HTTP:
        if isinstance(error, tipo_error):
            return Response({"detail": str(error)}, status=codigo)

    return None  # Cualquier otro error: Django responde 500.
