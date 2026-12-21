"""Valida lo que entra (la API NO confía en la app) y da formato JSON a lo que sale."""
from rest_framework import serializers

from apps.consultas.models import Consulta


PREFIJO_FOTO = "data:image/jpeg;base64,"
# ~600 KB de imagen: la app la reduce a 900 px antes de enviarla.
MAXIMO_FOTO = 800_000
MAXIMO_RESPUESTAS = 20


class ConsultaSerializer(serializers.ModelSerializer):
    sintoma = serializers.CharField(min_length=3, max_length=120, trim_whitespace=True)
    especialidad = serializers.CharField(min_length=3, max_length=80, trim_whitespace=True)
    recomendacion = serializers.CharField(min_length=5, max_length=1000, trim_whitespace=True)
    notas = serializers.CharField(max_length=500, required=False, allow_blank=True, trim_whitespace=True)
    foto = serializers.CharField(required=False, allow_blank=True, trim_whitespace=False)
    triaje = serializers.JSONField(required=False)
    tiene_foto = serializers.SerializerMethodField()
    # Coordenadas imposibles se rechazan con 400.
    latitud = serializers.FloatField(min_value=-90, max_value=90, required=False, allow_null=True)
    longitud = serializers.FloatField(min_value=-180, max_value=180, required=False, allow_null=True)

    class Meta:
        model = Consulta
        # "propietario" NO está a propósito: el dueño lo asigna el servidor.
        fields = [
            "id", "sintoma", "especialidad", "urgencia", "es_mayor", "recomendacion",
            "notas", "triaje", "foto", "tiene_foto", "latitud", "longitud", "creado_en", "actualizado_en",
        ]
        read_only_fields = ["id", "tiene_foto", "creado_en", "actualizado_en"]

    def get_tiene_foto(self, consulta) -> bool:
        return bool(consulta.foto)

    def validate_foto(self, valor):
        """Solo se acepta una imagen JPEG en base64 y de tamaño razonable."""
        if not valor:
            return ""
        if not valor.startswith(PREFIJO_FOTO):
            raise serializers.ValidationError("La foto debe ser una imagen JPEG.")
        if len(valor) > MAXIMO_FOTO:
            raise serializers.ValidationError("La foto es demasiado grande (máximo 600 KB).")
        return valor

    def validate_triaje(self, valor):
        """Diccionario pequeño de pregunta -> respuesta (textos cortos)."""
        if valor in (None, ""):
            return {}
        if not isinstance(valor, dict) or len(valor) > MAXIMO_RESPUESTAS:
            raise serializers.ValidationError("Formato de respuestas no válido.")
        for pregunta, respuesta in valor.items():
            if len(str(pregunta)) > 150 or not isinstance(respuesta, (str, bool, int)) or len(str(respuesta)) > 60:
                raise serializers.ValidationError("Formato de respuestas no válido.")
        return valor

    def validate(self, datos):
        """Latitud y longitud van juntas: o las dos o ninguna."""
        instancia = self.instance
        latitud = datos.get("latitud", getattr(instancia, "latitud", None))
        longitud = datos.get("longitud", getattr(instancia, "longitud", None))
        if (latitud is None) != (longitud is None):
            raise serializers.ValidationError({"latitud": ["Envía latitud y longitud juntas."]})
        return datos


class ConsultaListaSerializer(ConsultaSerializer):
    """Para la LISTA: igual pero sin la foto (pesa mucho); solo indica si tiene una."""

    class Meta(ConsultaSerializer.Meta):
        fields = [campo for campo in ConsultaSerializer.Meta.fields if campo != "foto"]
