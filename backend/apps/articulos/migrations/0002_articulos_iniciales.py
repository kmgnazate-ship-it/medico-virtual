"""Datos iniciales de la biblioteca: lecturas de MedlinePlus en español (Biblioteca Nacional de
Medicina de EE. UU.) y búsquedas de estudios en PubMed. Los resúmenes los escribió el equipo."""
from django.db import migrations

GUIA = "guia"
INV = "investigacion"
MP = "MedlinePlus en español"


def pubmed(terminos):
    return "https://pubmed.ncbi.nlm.nih.gov/?term=" + terminos.replace(" ", "+")


ARTICULOS = [
    # Gripe leve o congestión nasal
    ("gripe", "Resfrío común", "Resfrío: síntomas y cuidados en casa", GUIA, MP,
     "https://medlineplus.gov/spanish/commoncold.html",
     "Infección viral leve de nariz y garganta. Explica los síntomas, cuánto suele durar, cómo aliviarlo en casa y cuándo consultar."),
    ("gripe", "Gripe (influenza)", "Gripe: diferencias con el resfrío y prevención", GUIA, MP,
     "https://medlineplus.gov/spanish/flu.html",
     "La gripe es una infección respiratoria por virus que puede ser más fuerte que un resfrío. Señales de complicación y vacuna anual."),
    ("gripe", "Resfrío común", "Estudios sobre el tratamiento del resfriado común", INV, "PubMed",
     pubmed("common cold symptomatic treatment"),
     "Búsqueda de investigaciones científicas recientes sobre medidas para aliviar el resfriado."),
    # Dolor de estómago leve
    ("estomago", "Indigestión", "Indigestión: causas y cuidados", GUIA, MP,
     "https://medlineplus.gov/spanish/indigestion.html",
     "Molestia en la parte alta del abdomen después de comer. Hábitos que ayudan y síntomas que requieren atención médica."),
    ("estomago", "Gastroenteritis", "Gastroenteritis: cuidados e hidratación", GUIA, MP,
     "https://medlineplus.gov/spanish/gastroenteritis.html",
     "Inflamación del estómago y los intestinos, casi siempre por virus. Lo más importante es mantenerse hidratado."),
    ("estomago", "Deshidratación", "Deshidratación: cómo reconocerla", GUIA, MP,
     "https://medlineplus.gov/spanish/dehydration.html",
     "Sed intensa, orina oscura o mareo pueden indicar falta de líquidos. Cómo reponerlos y cuándo es peligroso."),
    ("estomago", "Dispepsia", "Estudios sobre la dispepsia (indigestión)", INV, "PubMed",
     pubmed("functional dyspepsia management"),
     "Búsqueda de investigaciones científicas sobre el manejo de la indigestión."),
    # Dolor de cabeza por tensión
    ("cabeza", "Dolor de cabeza", "Dolor de cabeza: tipos y cuidados", GUIA, MP,
     "https://medlineplus.gov/spanish/headache.html",
     "Los dolores de cabeza más comunes son por tensión. Explica los tipos, el alivio en casa y las señales de alarma."),
    ("cabeza", "Migraña", "Migraña: síntomas y desencadenantes", GUIA, MP,
     "https://medlineplus.gov/spanish/migraine.html",
     "Dolor de cabeza intenso que puede venir con náuseas o sensibilidad a la luz. Desencadenantes y prevención."),
    ("cabeza", "Cefalea tensional", "Estudios sobre el tratamiento de la cefalea tensional", INV, "PubMed",
     pubmed("tension-type headache treatment"),
     "Búsqueda de investigaciones científicas sobre el dolor de cabeza por tensión."),
    # Fiebre alta persistente
    ("fiebre", "Fiebre", "Fiebre: cuándo buscar atención médica", GUIA, MP,
     "https://medlineplus.gov/spanish/fever.html",
     "La fiebre es una defensa del cuerpo, pero si es muy alta o dura varios días necesita valoración médica."),
    ("fiebre", "Deshidratación", "Deshidratación: un riesgo con la fiebre", GUIA, MP,
     "https://medlineplus.gov/spanish/dehydration.html",
     "Con fiebre se pierden líquidos. Cómo reconocer la deshidratación y por qué hay que tomar líquidos."),
    ("fiebre", "Fiebre", "Estudios sobre la fiebre en adultos", INV, "PubMed",
     pubmed("fever adults evaluation management"),
     "Búsqueda de investigaciones científicas sobre la evaluación de la fiebre."),
    # Dolor intenso en el pecho o falta de aire
    ("pecho", "Dolor de pecho", "Dolor de pecho: señales de emergencia", GUIA, MP,
     "https://medlineplus.gov/spanish/chestpain.html",
     "El dolor de pecho puede tener muchas causas, algunas graves. Cuándo llamar de inmediato al 911."),
    ("pecho", "Ataque cardíaco", "Ataque cardíaco: reconoce las señales", GUIA, MP,
     "https://medlineplus.gov/spanish/heartattack.html",
     "Ocurre cuando se bloquea el paso de sangre al corazón. Cada minuto cuenta: señales y qué hacer."),
    ("pecho", "Dolor torácico", "Estudios sobre el dolor torácico agudo", INV, "PubMed",
     pubmed("acute chest pain emergency evaluation"),
     "Búsqueda de investigaciones científicas sobre la evaluación del dolor de pecho en emergencias."),
    # Dolor abdominal agudo e intenso
    ("abdominal", "Dolor abdominal", "Dolor abdominal: cuándo es una emergencia", GUIA, MP,
     "https://medlineplus.gov/spanish/abdominalpain.html",
     "Hay dolores leves y otros que necesitan atención urgente. Ubicación del dolor y señales de alarma."),
    ("abdominal", "Apendicitis", "Apendicitis: síntomas y tratamiento", GUIA, MP,
     "https://medlineplus.gov/spanish/appendicitis.html",
     "Inflamación del apéndice que suele causar dolor en la parte baja derecha del abdomen. Es una urgencia médica."),
    ("abdominal", "Abdomen agudo", "Estudios sobre el dolor abdominal agudo", INV, "PubMed",
     pubmed("acute abdominal pain emergency department"),
     "Búsqueda de investigaciones científicas sobre el dolor abdominal en emergencias."),
]


def cargar(apps, schema_editor):
    Articulo = apps.get_model("articulos", "Articulo")
    for sintoma, enfermedad, titulo, tipo, fuente, url, resumen in ARTICULOS:
        Articulo.objects.get_or_create(
            sintoma=sintoma,
            url=url,
            defaults={"enfermedad": enfermedad, "titulo": titulo, "tipo": tipo, "fuente": fuente, "resumen": resumen},
        )


def quitar(apps, schema_editor):
    Articulo = apps.get_model("articulos", "Articulo")
    for sintoma, _, _, _, _, url, _ in ARTICULOS:
        Articulo.objects.filter(sintoma=sintoma, url=url).delete()


class Migration(migrations.Migration):
    dependencies = [("articulos", "0001_initial")]
    operations = [migrations.RunPython(cargar, quitar)]
