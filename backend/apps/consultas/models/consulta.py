"""Modelo Consulta: cada objeto es una fila de la tabla "consultas_consulta"."""
import uuid

from django.conf import settings
from django.db import models


class Consulta(models.Model):
    """Un síntoma evaluado por un usuario, con su recomendación y dónde se registró (GPS)."""

    class Urgencia(models.TextChoices):
        BAJA = "baja", "Baja"
        MEDIA = "media", "Media"
        ALTA = "alta", "Alta"

    # UUID: no se puede adivinar el id de otra consulta (a diferencia de 1, 2, 3...).
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    # DUEÑO: base de la privacidad. Cada usuario solo ve sus consultas.
    propietario = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="consultas"
    )
    sintoma = models.CharField(max_length=120)
    especialidad = models.CharField(max_length=80)
    urgencia = models.CharField(max_length=10, choices=Urgencia.choices)
    es_mayor = models.BooleanField(default=False)
    recomendacion = models.TextField()
    # Lo que el usuario escribe sobre su caso (se puede editar: la U del CRUD).
    notas = models.TextField(blank=True, default="")
    # Respuestas del cuestionario de síntomas: {"pregunta": "sí/no", ...}.
    triaje = models.JSONField(default=dict, blank=True)
    # Recurso nativo (galería/cámara): foto opcional, guardada como imagen JPEG en base64
    # dentro de PostgreSQL (así no se pierde al reiniciar Render).
    foto = models.TextField(blank=True, default="")
    # Recurso nativo (GPS): dónde estaba el usuario al registrar la consulta. Opcional.
    latitud = models.FloatField(null=True, blank=True)
    longitud = models.FloatField(null=True, blank=True)
    creado_en = models.DateTimeField(auto_now_add=True)
    actualizado_en = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-creado_en"]
        verbose_name = "consulta"
        verbose_name_plural = "consultas"

    def __str__(self):
        return f"{self.sintoma} ({self.get_urgencia_display()})"
