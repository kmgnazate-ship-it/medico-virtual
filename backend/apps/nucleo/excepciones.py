"""Errores del negocio compartidos por todos los módulos.

El servicio y el repositorio NO conocen HTTP: lanzan estos errores y UNA sola función
(manejador_errores.py) los traduce a códigos HTTP (principio S de SOLID).

  ErrorAplicacion
  ├── ErrorValidacion   -> 400
  ├── NoEncontrado      -> 404
  ├── Conflicto         -> 409
  └── ErrorPersistencia -> 503
"""


class ErrorAplicacion(Exception):
    mensaje = "Ocurrió un error."

    def __init__(self, mensaje=None):
        super().__init__(mensaje or self.mensaje)


class ErrorValidacion(ErrorAplicacion):
    """Datos que incumplen una regla. "campos" = {campo: [mensajes]} (mismo formato que DRF)."""

    def __init__(self, campos):
        super().__init__("Datos no válidos.")
        self.campos = campos


class NoEncontrado(ErrorAplicacion):
    mensaje = "El recurso solicitado no existe."


class Conflicto(ErrorAplicacion):
    mensaje = "La operación entra en conflicto con un dato existente."


class ErrorPersistencia(ErrorAplicacion):
    mensaje = "No fue posible acceder a la base de datos."
