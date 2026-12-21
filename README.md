# Hestia · Salud Virtual (MEDICO-VIRTUAL)

App móvil de orientación de salud: el usuario elige un síntoma, responde un **cuestionario de
señales de alarma** y Hestia le indica si puede **cuidarse en casa**, si **debe acudir al médico**
(porque la app no puede tratarlo correctamente) o si es una **emergencia (911)**. La consulta se
guarda en su historial privado con notas, **foto** (galería o cámara), **ubicación GPS** y las
respuestas del cuestionario. Hestia puede **leer en voz alta** la última consulta.

## Funciones

- Registro, inicio de sesión, **cambiar de cuenta** y **añadir otra cuenta** (cuentas recientes del teléfono, sin contraseñas).
- Evaluación en 3 pasos: síntoma → preguntas sí/no → resultado (casa / médico / emergencia).
- Recursos nativos con permiso: **GPS** (expo-location), **galería y cámara** (expo-image-picker),
  **voz** (expo-speech) y **vibración** (expo-haptics).
- Historial con búsqueda, filtro por urgencia, deslizar para recargar y paginación.
- Detalle: editar urgencia y notas, cambiar o quitar la foto, escuchar la consulta, ver el lugar en el mapa y eliminar.

**Programación Móvil · IST Yavirac · Período 2026-2 · Docente: MSc. Diego Yánez**

## Integrantes

| Integrante | Usuario de GitHub |
|---|---|
| Ariel Guerrero | _(completar)_ |
| _(completar)_ | _(completar)_ |

## Arquitectura

```
┌──────────────────────────┐  HTTPS + JSON + JWT  ┌────────────────────────────────┐  SQL  ┌──────────────────┐
│ APP MÓVIL (Expo SDK 58,  │ ───────────────────► │ API Django REST (por capas)    │ ────► │ PostgreSQL       │
│ TypeScript, Expo Router) │ ◄─────────────────── │ Controller → Service →         │ ◄──── │ (Docker local o  │
│ login, CRUD, GPS         │                      │ Repository · JWT · dueño · RLS │       │  Supabase Free)  │
└──────────────────────────┘                      └────────────────────────────────┘       └──────────────────┘
```

- La app **nunca** habla directo con la base de datos: todo pasa por la API.
- RLS activado en todas las tablas: la clave pública de Supabase no puede leer nada.

## Estructura de carpetas

```
medico-virtual/
├── docker-compose.yml        PostgreSQL + API ("docker compose up")
├── render.yaml               Despliegue de la API en Render (HTTPS)
├── backend/                  API Django REST
│   ├── config/               settings.py (bcrypt, JWT, límite de intentos), urls.py
│   └── apps/
│       ├── nucleo/           errores → HTTP, RLS automático
│       ├── cuentas/          registro, login JWT, bloqueo por intentos, usuarios de prueba
│       └── consultas/        models, interfaces, repositories, services, serializers,
│                             controllers, permisos, tests
└── app/                      App móvil
    └── src/
        ├── app/              rutas (Expo Router): login, registro, (app)/(tabs), consulta/[id]
        ├── module/
        │   ├── compartido/   cliente HTTP (token, 401 → renovar), componentes, tema
        │   ├── cuentas/      sesión, SecureStore, validación zod, cierre por inactividad
        │   ├── consultas/    servicio HTTP, hook de lista, catálogo de síntomas, triaje
        │   └── perifericos/  GPS, galería/cámara, voz, vibración
        └── __tests__/        pruebas Jest
```

## Cómo ejecutarlo

### 1. API con Docker (computadora limpia)

Requisito: Docker Desktop.

```bash
cp backend/.env.example backend/.env        # Windows: copy backend\.env.example backend\.env
# Edita backend/.env y cambia DJANGO_SECRET_KEY por una clave propia
docker compose up --build
docker compose exec api python manage.py crear_usuarios_prueba
```

- Documentación OpenAPI (Swagger): http://localhost:8000/api/docs/
- Panel de administración: http://localhost:8000/admin/

### 2. API sin Docker (Python 3.12+)

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate                       # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env                       # y pon tu DATABASE_URL de Supabase (Session pooler)
python manage.py migrate
python manage.py crear_usuarios_prueba
python manage.py test                        # pruebas de la API
python manage.py runserver 0.0.0.0:8000
```

### 3. App móvil

```bash
cd app
npm install
copy .env.example .env                       # vacío = usa la IP de tu PC (puerto 8000)
npx expo start -c                            # escanear el QR con Expo Go
npm test                                     # pruebas de la app
npx tsc --noEmit                             # TypeScript sin errores
```

### 4. APK

```bash
cd app
eas login
eas build -p android --profile preview       # usa EXPO_PUBLIC_API_URL de eas.json (Render, HTTPS)
```

## Usuarios de prueba

Se crean con `python manage.py crear_usuarios_prueba`.

| Usuario | Contraseña | Rol |
|---|---|---|
| `paciente` | `Hestia-Prueba-2026` | Usuario normal: solo ve sus consultas |
| `admin` | `Hestia-Admin-2026` | Administrador: ve, edita y elimina todas; entra a `/admin/` |

## API

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/registro/` | Crear cuenta (201) |
| POST | `/api/auth/token/` | Iniciar sesión → `access` (15 min) y `refresh` |
| POST | `/api/auth/token/refrescar/` | Renovar el `access` |
| GET | `/api/auth/yo/` | Datos del usuario con sesión |
| GET | `/api/consultas/?search=&urgencia=&page=` | Listar con búsqueda (200) |
| POST | `/api/consultas/` | Crear (201) |
| GET / PUT / PATCH / DELETE | `/api/consultas/<uuid>/` | Ver, editar, eliminar (200 / 204; 404 si es ajena) |

## Seguridad implementada

| Medida | Dónde |
|---|---|
| Contraseñas con **bcrypt** | `PASSWORD_HASHERS` en `settings.py` (en la base empiezan con `bcrypt_sha256$`) |
| Secretos fuera del repositorio | `.env` en `.gitignore`; `.env.example` versionado |
| Roles y permisos | `EsPropietarioOAdministrador`; lo ajeno responde 404 |
| Validación de entradas en la API | `ConsultaSerializer`, `RegistroSerializer` (errores JSON por campo) |
| Límite de intentos y bloqueo temporal | 5 inicios de sesión por minuto por IP → 429 con mensaje |
| Tokens protegidos | JWT en `expo-secure-store`, `access` de 15 min y renovación automática |
| Cierre por inactividad | 5 min sin tocar la app → cierra sesión y borra tokens (`inactividad.ts`) |
| HTTPS | API publicada en Render |
| RLS | Activado en todas las tablas después de cada `migrate` |

## Manejo de errores

- **Sin conexión / API apagada**: mensaje claro y botón "Reintentar"; la app no se cierra.
- **Token vencido**: se renueva solo; si no se puede, vuelve al login con aviso.
- **Datos inválidos**: el mensaje de la API aparece junto a cada campo.

## Uso de inteligencia artificial

Declarado en los formatos A3 y A5 del equipo. Cada commit lleva la línea `IA: <herramienta>` o `IA: ninguna`.
