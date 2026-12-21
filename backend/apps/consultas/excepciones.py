"""Errores propios del módulo de consultas (heredan de los compartidos: el manejador ya los conoce)."""
from apps.nucleo.excepciones import NoEncontrado


class ConsultaNoEncontrada(NoEncontrado):
    """No existe O es de otro usuario. A propósito no se distingue: decir "es de otro"
    confirmaría que existe (fuga de información). Se responde 404 en ambos casos."""

    mensaje = "La consulta solicitada no existe."
