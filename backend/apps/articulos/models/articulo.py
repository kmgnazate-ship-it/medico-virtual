"""Modelo Articulo: biblioteca de lecturas médicas confiables (tabla "articulos_articulo").

Cada artículo se relaciona con un síntoma del catálogo de la app (gripe, cabeza, fiebre...),
para mostrarlo en el resultado de la evaluación y en la Biblioteca.
"""
from django.db import models


class Articulo(models.Model):
    class Tipo(models.TextChoices):
        GUIA = "guia", "Guía para pacientes"
        INVESTIGACION = "investigacion", "Investigación científica"

    titulo = models.CharField(max_length=160)
    enfermedad = models.CharField(max_length=80, help_text="Enfermedad o tema, por ejemplo: Gripe.")
    # Mismo identificador que usa la app en su catálogo (gripe, estomago, cabeza, fiebre, pecho, abdominal).
    sintoma = models.CharField(max_length=30, db_index=True)
    resumen = models.TextField(help_text="Resumen corto escrito por el equipo.")
    fuente = models.CharField(max_length=80)
    url = models.URLField(max_length=300)
    tipo = models.CharField(max_length=15, choices=Tipo.choices, default=Tipo.GUIA)
    activo = models.BooleanField(default=True)
    creado_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["sintoma", "tipo", "titulo"]
        verbose_name = "artículo"
        verbose_name_plural = "artículos"

    def __str__(self):
        return f"{self.titulo} ({self.fuente})"
