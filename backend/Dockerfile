# Imagen del backend: Python + dependencias + código.
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Primero solo requirements.txt: Docker reutiliza esta capa si las dependencias no cambian.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Archivos estáticos de Swagger y /admin/ (no necesita la base real).
RUN DJANGO_SECRET_KEY=solo-para-construir DATABASE_URL=sqlite:////tmp/build.db \
    python manage.py collectstatic --noinput

EXPOSE 8000

# Al arrancar: aplica migraciones (y activa RLS) y levanta gunicorn.
# 1 proceso: el límite de intentos se cuenta en una sola memoria.
CMD ["sh", "-c", "python manage.py migrate --noinput && gunicorn config.wsgi:application --bind 0.0.0.0:${PORT:-8000} --workers 1 --threads 4"]
