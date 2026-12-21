/**
 * CLIENTE HTTP COMPARTIDO: único archivo de la app que usa "fetch".
 *
 * FLUJO JWT:
 * 1. Cada petición privada lleva "Authorization: Bearer <access>".
 * 2. Si el servidor responde 401 (access vencido) se renueva UNA vez con el refresh y se repite.
 * 3. Si la renovación falla, la sesión terminó: se avisa para volver al login.
 *
 * No conoce el módulo de cuentas: recibe un "proveedor de autorización" (principio D de SOLID).
 */
import { obtenerUrlApi } from '@/module/compartido/api/configuracionApi';

// Render gratis "duerme" y tarda hasta ~1 minuto en despertar: por eso con HTTPS la espera es larga.
// En la red local (http://IP-de-la-PC) el servidor responde enseguida o está apagado: se espera poco.
export const ESPERA_MAXIMA_MS = 70000;
export const ESPERA_RED_LOCAL_MS = 12000;

export function esperaPara(url: string): number {
  return url.startsWith('https://') ? ESPERA_MAXIMA_MS : ESPERA_RED_LOCAL_MS;
}

export class ErrorApi extends Error {
  /** Código HTTP, o null si no hubo respuesta (sin conexión / servidor apagado). */
  estado: number | null;
  /** Mensajes de validación por campo, para mostrarlos junto a cada casilla. */
  campos: Record<string, string>;

  constructor(mensaje: string, estado: number | null, campos: Record<string, string> = {}) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.estado = estado;
    this.campos = campos;
  }
}

export interface ProveedorAutorizacion {
  obtenerAcceso(): string | null;
  renovar(): Promise<boolean>;
  alSesionExpirada(): void;
}

let proveedor: ProveedorAutorizacion | null = null;

export function configurarAutorizacion(nuevo: ProveedorAutorizacion | null) {
  proveedor = nuevo;
}

export interface OpcionesPeticion {
  metodo?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  cuerpo?: unknown;
  /** true = no enviar token (login, registro, refrescar). */
  publica?: boolean;
  /** Uso interno: segundo intento tras renovar el token. */
  reintento?: boolean;
}

/** Deja en un nivel los errores de Django: { campo: ["msg"] } -> { campo: "msg" }. */
export function aplanarErrores(datos: object, resultado: Record<string, string> = {}) {
  for (const [campo, valor] of Object.entries(datos)) {
    if (Array.isArray(valor)) {
      resultado[campo] = valor.map(String).join(' ');
    } else if (valor && typeof valor === 'object') {
      aplanarErrores(valor, resultado);
    } else if (typeof valor === 'string') {
      resultado[campo] = valor;
    }
  }
  return resultado;
}

export function crearError(estado: number, datos: unknown): ErrorApi {
  if (estado === 503) {
    return new ErrorApi('La base de datos no está disponible en este momento. Intenta más tarde.', estado);
  }
  if (datos && typeof datos === 'object') {
    if ('detail' in datos) return new ErrorApi(String((datos as { detail: unknown }).detail), estado);
    const campos = aplanarErrores(datos);
    const resumen = Object.values(campos).join('\n');
    return new ErrorApi(resumen || 'Datos no válidos.', estado, campos);
  }
  if (estado >= 500) return new ErrorApi('El servidor tuvo un problema. Intenta de nuevo.', estado);
  return new ErrorApi(`El servidor respondió con el código ${estado}.`, estado);
}

function leerJson(texto: string): unknown {
  try {
    return texto ? JSON.parse(texto) : undefined;
  } catch {
    return undefined;
  }
}

function armarCabeceras(opciones: OpcionesPeticion): Record<string, string> {
  const cabeceras: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
  const acceso = opciones.publica ? null : proveedor?.obtenerAcceso();
  if (acceso) cabeceras.Authorization = `Bearer ${acceso}`;
  return cabeceras;
}

export async function peticion<T>(ruta: string, opciones: OpcionesPeticion = {}): Promise<T> {
  const url = `${obtenerUrlApi()}${ruta}`;
  const control = new AbortController();
  let agotado = false;
  const temporizador = setTimeout(() => {
    agotado = true;
    control.abort();
  }, esperaPara(url));

  let respuesta: Response;
  let texto: string;
  try {
    respuesta = await fetch(url, {
      method: opciones.metodo ?? 'GET',
      headers: armarCabeceras(opciones),
      body: opciones.cuerpo !== undefined ? JSON.stringify(opciones.cuerpo) : undefined,
      signal: control.signal,
    });
    texto = await respuesta.text();
  } catch {
    // Sin respuesta: sin internet, servidor apagado o tiempo agotado. La app NO se cierra.
    throw new ErrorApi(
      agotado
        ? 'El servidor tardó demasiado en responder. Revisa tu conexión e intenta de nuevo.'
        : 'No hay conexión con el servidor. Revisa tu internet o que la API esté encendida.',
      null,
    );
  } finally {
    clearTimeout(temporizador);
  }

  // Access vencido: renovar UNA vez y repetir la petición.
  if (respuesta.status === 401 && !opciones.publica && !opciones.reintento && proveedor) {
    if (await proveedor.renovar()) {
      return peticion<T>(ruta, { ...opciones, reintento: true });
    }
    proveedor.alSesionExpirada();
    throw new ErrorApi('Tu sesión expiró. Inicia sesión de nuevo.', 401);
  }

  const datos = leerJson(texto);
  if (!respuesta.ok) throw crearError(respuesta.status, datos);
  return datos as T; // En DELETE (204) no hay contenido.
}
