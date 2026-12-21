"""Limite de intentos (bloqueo temporal) que funciona detras del proxy de Render.

Login: se cuenta por CUENTA (usuario escrito); tras 5 intentos en 1 minuto se bloquea.
Registro: se cuenta por la IP real del cliente (primera de X-Forwarded-For).
"""
from rest_framework.throttling import SimpleRateThrottle


def ip_real(request):
    reenviada = request.META.get("HTTP_X_FORWARDED_FOR", "")
    if reenviada:
        return reenviada.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR", "") or "desconocida"


class LimiteLogin(SimpleRateThrottle):
    scope = "login"

    def get_cache_key(self, request, view):
        usuario = str(request.data.get("username", "")).strip().lower()
        identidad = "u:" + usuario if usuario else "ip:" + ip_real(request)
        return self.cache_format % {"scope": self.scope, "ident": identidad}


class LimiteRegistro(SimpleRateThrottle):
    scope = "registro"

    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": ip_real(request)}
