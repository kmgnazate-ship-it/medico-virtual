"""Pruebas de cuentas: registro, login con JWT, bcrypt y bloqueo por intentos."""
from django.contrib.auth import get_user_model
from django.core.cache import cache
from rest_framework.test import APITestCase


class ApiCuentasTests(APITestCase):
    def setUp(self):
        cache.clear()

    def registrar(self, username="Ana", password="Clave-Segura-9", email="ana@correo.ec"):
        return self.client.post(
            "/api/auth/registro/", {"username": username, "email": email, "password": password}, format="json"
        )

    def test_registro_guarda_usuario_en_minusculas(self):
        respuesta = self.registrar()
        self.assertEqual(respuesta.status_code, 201)
        self.assertEqual(respuesta.data["username"], "ana")
        self.assertNotIn("password", respuesta.data)

    def test_contrasena_se_guarda_con_bcrypt(self):
        self.registrar()
        usuario = get_user_model().objects.get(username="ana")
        self.assertTrue(usuario.password.startswith("bcrypt_sha256$"))
        self.assertNotIn("Clave-Segura-9", usuario.password)

    def test_contrasena_debil_se_rechaza(self):
        respuesta = self.registrar(password="12345678")
        self.assertEqual(respuesta.status_code, 400)
        self.assertIn("password", respuesta.data)

    def test_usuario_repetido_se_rechaza(self):
        self.registrar()
        respuesta = self.registrar(username="ANA", email="otro@correo.ec")
        self.assertEqual(respuesta.status_code, 400)
        self.assertIn("username", respuesta.data)

    def test_login_y_ruta_protegida(self):
        self.registrar()
        tokens = self.client.post(
            "/api/auth/token/", {"username": "ANA", "password": "Clave-Segura-9"}, format="json"
        )
        self.assertEqual(tokens.status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens.data['access']}")
        yo = self.client.get("/api/auth/yo/")
        self.assertEqual(yo.data["username"], "ana")

    def test_renovar_token(self):
        self.registrar()
        tokens = self.client.post(
            "/api/auth/token/", {"username": "ana", "password": "Clave-Segura-9"}, format="json"
        )
        nuevo = self.client.post("/api/auth/token/refrescar/", {"refresh": tokens.data["refresh"]}, format="json")
        self.assertEqual(nuevo.status_code, 200)
        self.assertIn("access", nuevo.data)

    def test_bloqueo_temporal_tras_intentos_fallidos(self):
        self.registrar()
        for _ in range(5):
            fallido = self.client.post(
                "/api/auth/token/", {"username": "ana", "password": "incorrecta"}, format="json"
            )
            self.assertEqual(fallido.status_code, 401)
        bloqueado = self.client.post(
            "/api/auth/token/", {"username": "ana", "password": "Clave-Segura-9"}, format="json"
        )
        self.assertEqual(bloqueado.status_code, 429)
        self.assertIn("bloqueado", bloqueado.data["detail"])
