"""Pruebas de la biblioteca de artículos (datos iniciales, búsqueda, filtros y sesión obligatoria)."""
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase


class ApiArticulosTests(APITestCase):
    def setUp(self):
        self.client.force_authenticate(get_user_model().objects.create_user("ana", "ana@correo.ec", "Clave-Segura-9"))

    def test_sin_token_responde_401(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get("/api/articulos/").status_code, 401)

    def test_datos_iniciales_cargados(self):
        datos = self.client.get("/api/articulos/").data
        self.assertGreaterEqual(datos["count"], 19)
        for articulo in datos["results"]:
            self.assertTrue(articulo["url"].startswith("https://"))

    def test_filtrar_por_sintoma_y_tipo(self):
        datos = self.client.get("/api/articulos/?sintoma=cabeza").data
        self.assertEqual(datos["count"], 3)
        self.assertTrue(all(a["sintoma"] == "cabeza" for a in datos["results"]))
        investigacion = self.client.get("/api/articulos/?sintoma=cabeza&tipo=investigacion").data
        self.assertEqual(investigacion["count"], 1)
        self.assertEqual(investigacion["results"][0]["fuente"], "PubMed")

    def test_buscar_por_texto(self):
        datos = self.client.get("/api/articulos/?search=migra").data
        self.assertEqual(datos["count"], 1)
        self.assertEqual(datos["results"][0]["enfermedad"], "Migraña")

    def test_tipo_desconocido_se_ignora(self):
        todos = self.client.get("/api/articulos/?sintoma=pecho").data["count"]
        self.assertEqual(self.client.get("/api/articulos/?sintoma=pecho&tipo=xyz").data["count"], todos)
