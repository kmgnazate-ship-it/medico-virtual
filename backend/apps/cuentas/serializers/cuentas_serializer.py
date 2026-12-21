"""Validan la FORMA de los datos de cuentas (las reglas de negocio están en el servicio)."""
from django.contrib.auth import get_user_model
from django.contrib.auth.validators import UnicodeUsernameValidator
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from apps.cuentas.services.servicio_cuentas import normalizar_usuario


class RegistroSerializer(serializers.Serializer):
    username = serializers.CharField(min_length=3, max_length=150, validators=[UnicodeUsernameValidator()])
    email = serializers.EmailField(max_length=254)
    # write_only: la contraseña se recibe pero JAMÁS se devuelve.
    password = serializers.CharField(write_only=True, trim_whitespace=False, min_length=8, max_length=128)


class UsuarioSerializer(serializers.ModelSerializer):
    """Datos públicos de un usuario (nunca incluye la contraseña)."""

    class Meta:
        model = get_user_model()
        fields = ["id", "username", "email", "is_staff"]
        read_only_fields = fields


class LoginSerializer(TokenObtainPairSerializer):
    """Login de SimpleJWT, pero normalizando el usuario a minúsculas (como en el registro)."""

    default_error_messages = {"no_active_account": "Usuario o contraseña incorrectos."}

    def validate(self, attrs):
        attrs[self.username_field] = normalizar_usuario(attrs.get(self.username_field, ""))
        return super().validate(attrs)
