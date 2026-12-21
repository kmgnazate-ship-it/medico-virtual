"""Reglas de negocio de las consultas (no sabe nada de HTTP ni de SQL).

PRIVACIDAD (capa 3 de 3): el dueño es SIEMPRE el usuario del token; la app no puede enviarlo.
"""
from apps.consultas.excepciones import ConsultaNoEncontrada
from apps.consultas.interfaces import RepositorioConsultas

URGENCIA_ALTA = "alta"


def aplicar_reglas(datos):
    """Regla: una consulta de urgencia ALTA siempre es síntoma mayor (debe ir al médico)."""
    if datos.get("urgencia") == URGENCIA_ALTA:
        datos["es_mayor"] = True
    return datos


class ServicioConsultas:
    def __init__(self, repositorio: RepositorioConsultas):
        self._repositorio = repositorio  # Inyección de dependencias (principio D).

    def listar(self, usuario, texto=None, urgencia=None):
        texto = texto.strip() if texto else None
        return self._repositorio.listar(usuario, texto, urgencia or None)

    def obtener(self, usuario, consulta_id):
        consulta = self._repositorio.obtener_por_id(usuario, consulta_id)
        if consulta is None:
            raise ConsultaNoEncontrada()
        return consulta

    def crear(self, usuario, datos):
        return self._repositorio.crear(usuario, aplicar_reglas(dict(datos)))

    def actualizar(self, usuario, consulta_id, datos):
        consulta = self.obtener(usuario, consulta_id)
        return self._repositorio.actualizar(consulta, aplicar_reglas(dict(datos)))

    def eliminar(self, usuario, consulta_id):
        self._repositorio.eliminar(self.obtener(usuario, consulta_id))
