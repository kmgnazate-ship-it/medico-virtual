"""Reglas de la biblioteca de artículos (sin HTTP ni SQL)."""
from apps.articulos.interfaces import RepositorioArticulos

TIPOS_VALIDOS = {"guia", "investigacion"}


class ServicioArticulos:
    def __init__(self, repositorio: RepositorioArticulos):
        self._repositorio = repositorio

    def listar(self, texto=None, sintoma=None, tipo=None):
        texto = texto.strip()[:100] if texto else None
        sintoma = sintoma.strip().lower()[:30] if sintoma else None
        tipo = tipo if tipo in TIPOS_VALIDOS else None  # Un tipo desconocido se ignora.
        return self._repositorio.listar(texto or None, sintoma or None, tipo)
