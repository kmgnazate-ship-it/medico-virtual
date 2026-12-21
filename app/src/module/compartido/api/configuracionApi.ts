/**
 * CONFIGURACIÓN DE LA API
 * 1. Si existe EXPO_PUBLIC_API_URL (APK, Render con HTTPS) se usa esa dirección.
 * 2. En Expo Go, si no está definida, se usa la IP de la PC que sirve la app (puerto 8000):
 *    es la misma IP que muestra la pantalla de Inicio.
 */
import Constants from 'expo-constants';

/** IP de la PC que ejecuta "npx expo start" (o null si no se conoce). */
export function obtenerIpServidorDesarrollo(): string | null {
  const hostUri = Constants.expoConfig?.hostUri ?? '';
  const ip = hostUri.split(':')[0];
  return ip ? ip : null;
}

/** Quita la barra final: "https://x/api/" -> "https://x/api". */
export function normalizarUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function obtenerUrlApi(): string {
  const configurada = process.env.EXPO_PUBLIC_API_URL;
  if (configurada && configurada.trim()) return normalizarUrl(configurada);
  const ip = obtenerIpServidorDesarrollo() ?? '127.0.0.1';
  return `http://${ip}:8000/api`;
}
