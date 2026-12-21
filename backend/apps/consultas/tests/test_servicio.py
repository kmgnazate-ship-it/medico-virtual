"""Pruebas UNITARIAS del servicio: usan un repositorio en memoria (sin base de datos).

Demuestran los principios D y L: el servicio funciona igual con cualquier repositorio
que cumpla el contrato.
"""
from types import SimpleNamespace

from django.test import SimpleTestCase

from apps.consultas.excepciones import ConsultaNoEncontrada
from apps.consultas.interfaces import RepositorioConsultas
from apps.consultas.services import ServicioConsultas


class RepositorioMemoria(RepositorioConsultas):
    def __init__(self):
        self.filas = []

    def listar(self, usuario, texto=None, urgencia=None):
        filas = [f for f in self.filas if f.propietario == usuario]
        if texto:
            filas = [f for f in filas if texto.lower() in f.sintoma.lower()]
        if urgencia:
            filas = [f for f in filas if f.urgencia == urgencia]
        return filas

    def obtener_por_id(self, usuario, consulta_id):
        return next((f for f in self.filas if f.id == consulta_id and f.propietario == usuario), None)

    def crear(self, propietario, datos):
        fila = SimpleNamespace(id=len(self.filas) + 1, propietario=propietario, **datos)
        self.filas.append(fila)
        return fila

    def actualizar(self, consulta, datos):
        for campo, valor in datos.items():
            setattr(consulta, campo, valor)
        return consulta

    def eliminar(self, consulta):
        self.filas.remove(consulta)


DATOS = {
    "sintoma": "Dolor de cabeza",
    "especialidad": "Medicina General",
    "urgencia": "baja",
    "es_mayor": False,
    "recomendacion": "Descansa y bebe agua.",
}


class ServicioConsultasTests(SimpleTestCase):
    def setUp(self):
        self.repo = RepositorioMemoria()
        self.servicio = ServicioConsultas(self.repo)
        self.ana, self.luis = "ana", "luis"

    def test_urgencia_alta_siempre_es_sintoma_mayor(self):
        consulta = self.servicio.crear(self.ana, {**DATOS, "urgencia": "alta", "es_mayor": False})
        self.assertTrue(consulta.es_mayor)

    def test_urgencia_baja_respeta_es_mayor(self):
        self.assertFalse(self.servicio.crear(self.ana, DATOS).es_mayor)

    def test_no_se_ve_la_consulta_de_otro_usuario(self):
        consulta = self.servicio.crear(self.ana, DATOS)
        with self.assertRaises(ConsultaNoEncontrada):
            self.servicio.obtener(self.luis, consulta.id)

    def test_listar_limpia_el_texto_de_busqueda(self):
        self.servicio.crear(self.ana, DATOS)
        self.assertEqual(len(self.servicio.listar(self.ana, texto="  cabeza  ")), 1)

    def test_eliminar_consulta_ajena_falla(self):
        consulta = self.servicio.crear(self.ana, DATOS)
        with self.assertRaises(ConsultaNoEncontrada):
            self.servicio.eliminar(self.luis, consulta.id)
        self.assertEqual(len(self.repo.filas), 1)
