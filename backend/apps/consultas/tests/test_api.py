"""Pruebas de la API completa (HTTP + permisos + base temporal en memoria)."""
import uuid

from django.contrib.auth import get_user_model
from django.core.cache import cache
from rest_framework.test import APITestCase

DATOS = {
    "sintoma": "Fiebre alta persistente",
    "especialidad": "Urgencias",
    "urgencia": "alta",
    "es_mayor": True,
    "recomendacion": "Acude a un centro de salud.",
    "latitud": -0.2202,
    "longitud": -78.5122,
}


class ApiConsultasTests(APITestCase):
    def setUp(self):
        cache.clear()  # El límite de intentos usa la caché: se limpia entre pruebas.
        modelo = get_user_model()
        self.ana = modelo.objects.create_user("ana", "ana@correo.ec", "Clave-Segura-9")
        self.luis = modelo.objects.create_user("luis", "luis@correo.ec", "Clave-Segura-9")

    def entrar(self, usuario):
        self.client.force_authenticate(usuario)

    def test_sin_token_responde_401(self):
        self.assertEqual(self.client.get("/api/consultas/").status_code, 401)

    def test_crud_completo(self):
        self.entrar(self.ana)
        creada = self.client.post("/api/consultas/", DATOS, format="json")
        self.assertEqual(creada.status_code, 201)
        ruta = f"/api/consultas/{creada.data['id']}/"

        lista = self.client.get("/api/consultas/")
        self.assertEqual(lista.data["count"], 1)

        editada = self.client.patch(ruta, {"notas": "Me tomé la temperatura: 39,5 °C"}, format="json")
        self.assertEqual(editada.status_code, 200)
        self.assertIn("39,5", editada.data["notas"])

        self.assertEqual(self.client.delete(ruta).status_code, 204)
        self.assertEqual(self.client.get(ruta).status_code, 404)

    def test_busqueda_por_texto_y_urgencia(self):
        self.entrar(self.ana)
        self.client.post("/api/consultas/", DATOS, format="json")
        self.client.post(
            "/api/consultas/",
            {**DATOS, "sintoma": "Dolor de cabeza", "urgencia": "baja", "es_mayor": False},
            format="json",
        )
        self.assertEqual(self.client.get("/api/consultas/?search=cabeza").data["count"], 1)
        self.assertEqual(self.client.get("/api/consultas/?urgencia=alta").data["count"], 1)

    def test_consulta_ajena_responde_404(self):
        self.entrar(self.ana)
        creada = self.client.post("/api/consultas/", DATOS, format="json")
        self.entrar(self.luis)
        ruta = f"/api/consultas/{creada.data['id']}/"
        self.assertEqual(self.client.get(ruta).status_code, 404)
        self.assertEqual(self.client.delete(ruta).status_code, 404)
        self.assertEqual(self.client.get("/api/consultas/").data["count"], 0)

    def test_administrador_ve_todas(self):
        self.entrar(self.ana)
        creada = self.client.post("/api/consultas/", DATOS, format="json")
        admin = get_user_model().objects.create_user("admin", "admin@correo.ec", "Clave-Segura-9", is_staff=True)
        self.entrar(admin)
        self.assertEqual(self.client.get(f"/api/consultas/{creada.data['id']}/").status_code, 200)

    def test_validacion_rechaza_datos_invalidos(self):
        self.entrar(self.ana)
        respuesta = self.client.post(
            "/api/consultas/", {**DATOS, "sintoma": "", "urgencia": "rapida", "latitud": 200}, format="json"
        )
        self.assertEqual(respuesta.status_code, 400)
        for campo in ("sintoma", "urgencia", "latitud"):
            self.assertIn(campo, respuesta.data)

    def test_latitud_sin_longitud_es_invalida(self):
        self.entrar(self.ana)
        datos = {**DATOS}
        datos.pop("longitud")
        self.assertEqual(self.client.post("/api/consultas/", datos, format="json").status_code, 400)

    def test_el_cliente_no_puede_elegir_el_dueno(self):
        self.entrar(self.ana)
        creada = self.client.post("/api/consultas/", {**DATOS, "propietario": self.luis.id}, format="json")
        self.entrar(self.luis)
        self.assertEqual(self.client.get(f"/api/consultas/{creada.data['id']}/").status_code, 404)

    def test_id_inexistente_responde_404(self):
        self.entrar(self.ana)
        self.assertEqual(self.client.get(f"/api/consultas/{uuid.uuid4()}/").status_code, 404)


FOTO = "data:image/jpeg;base64," + "A" * 100


class ApiFotoTriajeTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.ana = get_user_model().objects.create_user("ana", "ana@correo.ec", "Clave-Segura-9")
        self.client.force_authenticate(self.ana)

    def test_foto_y_triaje_se_guardan(self):
        datos = {**DATOS, "foto": FOTO, "triaje": {"¿Te cuesta respirar?": "no"}}
        creada = self.client.post("/api/consultas/", datos, format="json")
        self.assertEqual(creada.status_code, 201)
        detalle = self.client.get(f"/api/consultas/{creada.data['id']}/")
        self.assertEqual(detalle.data["foto"], FOTO)
        self.assertEqual(detalle.data["triaje"], {"¿Te cuesta respirar?": "no"})

    def test_la_lista_no_envia_la_foto(self):
        self.client.post("/api/consultas/", {**DATOS, "foto": FOTO}, format="json")
        fila = self.client.get("/api/consultas/").data["results"][0]
        self.assertNotIn("foto", fila)
        self.assertTrue(fila["tiene_foto"])

    def test_foto_invalida_o_enorme_se_rechaza(self):
        malo = self.client.post("/api/consultas/", {**DATOS, "foto": "hola"}, format="json")
        self.assertEqual(malo.status_code, 400)
        enorme = self.client.post(
            "/api/consultas/", {**DATOS, "foto": "data:image/jpeg;base64," + "A" * 900_000}, format="json"
        )
        self.assertEqual(enorme.status_code, 400)

    def test_quitar_la_foto(self):
        creada = self.client.post("/api/consultas/", {**DATOS, "foto": FOTO}, format="json")
        ruta = f"/api/consultas/{creada.data['id']}/"
        self.assertEqual(self.client.patch(ruta, {"foto": ""}, format="json").data["tiene_foto"], False)

    def test_triaje_con_formato_invalido(self):
        respuesta = self.client.post("/api/consultas/", {**DATOS, "triaje": ["no", "es", "dict"]}, format="json")
        self.assertEqual(respuesta.status_code, 400)
