"""Configuración central del backend de Hestia · Salud Virtual (MEDICO-VIRTUAL).

REGLA DE ORO: los secretos (SECRET_KEY, contraseña de la base) NO se escriben aquí.
Se leen del archivo .env, que nunca se sube a git (ver .env.example).
"""
import os
import socket
import sys
from datetime import timedelta
from pathlib import Path

import dj_database_url
from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

# Carga las variables del archivo .env (si existe) para que os.getenv pueda leerlas.
load_dotenv(BASE_DIR / ".env")

# True cuando se ejecuta "python manage.py test".
EJECUTANDO_PRUEBAS = len(sys.argv) > 1 and sys.argv[1] == "test"


def leer_lista(nombre):
    """Convierte una variable como "a,b,c" en la lista ["a", "b", "c"]."""
    return [valor.strip() for valor in os.getenv(nombre, "").split(",") if valor.strip()]


def leer_booleano(nombre, por_defecto="False"):
    """Lee una variable True/False del .env."""
    return os.getenv(nombre, por_defecto).strip().lower() == "true"


def ip_red_local():
    """IP de esta computadora en la red Wi-Fi (la que usa el celular en desarrollo)."""
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as conexion:
        try:
            conexion.connect(("192.0.2.1", 80))  # No envía datos.
            return conexion.getsockname()[0]
        except OSError:
            return "127.0.0.1"


# ---------------------------------------------------------------------------
# Seguridad básica
# ---------------------------------------------------------------------------
# Clave que firma la información y los tokens JWT. Sin valor por defecto a propósito:
# si falta en el .env el proyecto no arranca (no queda una clave débil escondida).
if EJECUTANDO_PRUEBAS:
    SECRET_KEY = os.getenv("DJANGO_SECRET_KEY", "clave-solo-para-pruebas-automaticas-0123456789")
else:
    SECRET_KEY = os.getenv("DJANGO_SECRET_KEY")
    if not SECRET_KEY:
        raise ImproperlyConfigured("Falta DJANGO_SECRET_KEY en el archivo .env (copia .env.example).")

DEBUG = leer_booleano("DJANGO_DEBUG")

ALLOWED_HOSTS = leer_lista("DJANGO_ALLOWED_HOSTS") or ["localhost", "127.0.0.1"]
if DEBUG:
    # En desarrollo se acepta la IP local (celular físico) y 10.0.2.2 (emulador de Android).
    ALLOWED_HOSTS += [ip_red_local(), "10.0.2.2"]

# Render (y otros proveedores) terminan el HTTPS en un proxy: esta cabecera indica que
# la petición original llegó cifrada.
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
CSRF_TRUSTED_ORIGINS = leer_lista("CSRF_TRUSTED_ORIGINS")
if not DEBUG and not EJECUTANDO_PRUEBAS:
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True

# ---------------------------------------------------------------------------
# Aplicaciones
# ---------------------------------------------------------------------------
INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # Terceros
    "rest_framework",
    "rest_framework_simplejwt",
    "drf_spectacular",
    "drf_spectacular_sidecar",
    "corsheaders",
    # Módulos propios (uno por función del sistema)
    "apps.nucleo",  # Errores compartidos, traducción a HTTP y RLS automático.
    "apps.cuentas",  # Registro, inicio de sesión y renovación de tokens.
    "apps.consultas",  # CRUD de consultas médicas (entidad principal).
    "apps.articulos",  # Biblioteca de artículos médicos confiables.
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",  # Sirve Swagger y /admin/ en producción.
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ]
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"

# ---------------------------------------------------------------------------
# Base de datos: PostgreSQL (Docker local o Supabase Free)
# ---------------------------------------------------------------------------
if EJECUTANDO_PRUEBAS:
    # Las pruebas usan una base temporal en memoria: nunca tocan los datos reales.
    DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"}}
else:
    URL_BASE_DATOS = os.getenv("DATABASE_URL", "")
    if not URL_BASE_DATOS or "PROJECT_REF" in URL_BASE_DATOS:
        raise ImproperlyConfigured("Falta DATABASE_URL en el archivo .env (copia .env.example).")
    DATABASES = {
        "default": dj_database_url.parse(
            URL_BASE_DATOS,
            # Supabase exige conexión cifrada; el Postgres de Docker no.
            ssl_require=leer_booleano("DB_SSL_REQUIRE"),
            # Reutiliza la conexión unos segundos: evita abrir una conexión nueva con Supabase en
            # cada petición (era lo que hacía lenta la app). Con el Transaction pooler usar 0.
            conn_max_age=int(os.getenv("DB_CONN_MAX_AGE", "60")),
            conn_health_checks=True,
        )
    }
    # Si se usa el Transaction pooler de Supabase (puerto 6543) hace falta esta opción.
    DATABASES["default"]["DISABLE_SERVER_SIDE_CURSORS"] = True

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# ---------------------------------------------------------------------------
# Contraseñas: bcrypt (seguridad obligatoria)
# ---------------------------------------------------------------------------
# El PRIMERO de la lista es el que se usa para guardar contraseñas nuevas.
# Los demás solo sirven para leer contraseñas antiguas: Django las convierte a bcrypt
# automáticamente la próxima vez que ese usuario inicia sesión.
PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.BCryptSHA256PasswordHasher",
    "django.contrib.auth.hashers.PBKDF2PasswordHasher",
    "django.contrib.auth.hashers.PBKDF2SHA1PasswordHasher",
]

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 8}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

# ---------------------------------------------------------------------------
# Idioma, archivos estáticos
# ---------------------------------------------------------------------------
LANGUAGE_CODE = "es-ec"
TIME_ZONE = "America/Guayaquil"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

CORS_ALLOWED_ORIGINS = leer_lista("CORS_ALLOWED_ORIGINS")

# ---------------------------------------------------------------------------
# API REST
# ---------------------------------------------------------------------------
REST_FRAMEWORK = {
    # QUIÉN ERES: token JWT en la cabecera "Authorization: Bearer <token>".
    "DEFAULT_AUTHENTICATION_CLASSES": ["rest_framework_simplejwt.authentication.JWTAuthentication"],
    # QUÉ PUEDES HACER: por defecto TODA la API exige sesión (registro y login se abren a propósito).
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 20,
    # LÍMITE DE INTENTOS: tras 5 intentos de login por minuto desde la misma IP, la API
    # bloquea temporalmente y responde 429.
    "DEFAULT_THROTTLE_RATES": {
        "login": os.getenv("THROTTLE_LOGIN", "5/min"),
        "registro": os.getenv("THROTTLE_REGISTRO", "10/min"),
    },
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "EXCEPTION_HANDLER": "apps.nucleo.manejador_errores.manejar_errores",
}

# Tokens con expiración corta: si roban el access sirve muy poco tiempo.
SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=int(os.getenv("JWT_ACCESS_MINUTOS", "15"))),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=int(os.getenv("JWT_REFRESH_DIAS", "1"))),
    "ROTATE_REFRESH_TOKENS": True,  # Cada renovación entrega también un refresh nuevo.
    "UPDATE_LAST_LOGIN": True,
}

SPECTACULAR_SETTINGS = {
    "TITLE": "API Hestia · Salud Virtual",
    "DESCRIPTION": "Backend de MEDICO-VIRTUAL: cuentas con JWT y CRUD de consultas por usuario.",
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "SWAGGER_UI_DIST": "SIDECAR",
    "SWAGGER_UI_FAVICON_HREF": "SIDECAR",
    "REDOC_DIST": "SIDECAR",
}
