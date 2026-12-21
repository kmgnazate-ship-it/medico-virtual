/**
 * CENTROS DE EMERGENCIA CERCANOS (con la ubicación GPS autorizada).
 * Se consultan los hospitales del mapa abierto OpenStreetMap (servicio público Overpass,
 * sin clave) y se ordenan por distancia. Si no hay internet o no responde, se ofrece
 * buscar en Google Maps.
 */
import type { PuntoGps } from '@/module/perifericos/servicios/ubicacion';

export interface CentroSalud {
  nombre: string;
  latitud: number;
  longitud: number;
  distanciaKm: number;
  /** true si el mapa indica que atiende emergencias. */
  emergencias: boolean;
  telefono: string | null;
}

const SERVIDORES = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
const ESPERA_MS = 15000;

/** Distancia en km entre dos puntos (fórmula de Haversine). */
export function distanciaKm(a: PuntoGps, b: PuntoGps): number {
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.latitud - a.latitud);
  const dLon = rad(b.longitud - a.longitud);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitud)) * Math.cos(rad(b.latitud)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export function consultaOverpass({ latitud, longitud }: PuntoGps, radioMetros: number): string {
  const zona = `(around:${radioMetros},${latitud},${longitud})`;
  return `[out:json][timeout:15];(nwr["amenity"="hospital"]${zona};nwr["healthcare"="hospital"]${zona};nwr["amenity"="clinic"]["emergency"="yes"]${zona};);out center 40;`;
}

interface ElementoOverpass {
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

/** Convierte la respuesta de Overpass en centros ordenados por distancia (sin repetidos). */
export function interpretarOverpass(datos: unknown, origen: PuntoGps, maximo = 5): CentroSalud[] {
  const elementos = (datos as { elements?: ElementoOverpass[] })?.elements ?? [];
  const vistos = new Set<string>();
  const centros: CentroSalud[] = [];
  for (const el of elementos) {
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (typeof lat !== 'number' || typeof lon !== 'number') continue;
    const tags = el.tags ?? {};
    const nombre = tags.name || tags['name:es'] || 'Centro de salud sin nombre';
    const clave = nombre.toLowerCase();
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    centros.push({
      nombre,
      latitud: lat,
      longitud: lon,
      distanciaKm: distanciaKm(origen, { latitud: lat, longitud: lon }),
      emergencias: tags.emergency === 'yes',
      telefono: tags.phone || tags['contact:phone'] || null,
    });
  }
  // Primero los que atienden emergencias si están a distancia parecida (menos de 1 km de diferencia).
  return centros
    .sort((a, b) => {
      const diferencia = a.distanciaKm - b.distanciaKm;
      if (Math.abs(diferencia) < 1 && a.emergencias !== b.emergencias) return a.emergencias ? -1 : 1;
      return diferencia;
    })
    .slice(0, maximo);
}

export type Buscador = (url: string, init: RequestInit) => Promise<Response>;

async function pedir(servidor: string, consulta: string, buscador: Buscador): Promise<unknown> {
  const control = new AbortController();
  const temporizador = setTimeout(() => control.abort(), ESPERA_MS);
  try {
    const respuesta = await buscador(servidor, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(consulta)}`,
      signal: control.signal,
    });
    if (!respuesta.ok) throw new Error(`Overpass ${respuesta.status}`);
    return await respuesta.json();
  } finally {
    clearTimeout(temporizador);
  }
}

/** Busca centros a 10 km; si no hay, amplía a 30 km. Prueba un servidor alterno si el primero falla. */
export async function buscarCentrosCercanos(origen: PuntoGps, buscador: Buscador = fetch): Promise<CentroSalud[]> {
  for (const radio of [10000, 30000]) {
    let ultimoError: unknown = null;
    for (const servidor of SERVIDORES) {
      try {
        const centros = interpretarOverpass(await pedir(servidor, consultaOverpass(origen, radio), buscador), origen);
        if (centros.length > 0 || radio === 30000) return centros;
        ultimoError = null;
        break; // Respondió pero sin resultados: probar con un radio mayor.
      } catch (error) {
        ultimoError = error;
      }
    }
    if (ultimoError) throw new Error('No se pudo consultar el mapa de centros de salud. Revisa tu internet.');
  }
  return [];
}

export const enlaces = {
  comoLlegar: (c: Pick<CentroSalud, 'latitud' | 'longitud'>) =>
    `https://www.google.com/maps/dir/?api=1&destination=${c.latitud},${c.longitud}`,
  buscarEnMapa: (origen?: PuntoGps | null) =>
    origen
      ? `https://www.google.com/maps/search/hospital+emergencias/@${origen.latitud},${origen.longitud},14z`
      : 'https://www.google.com/maps/search/?api=1&query=hospital+emergencias+cerca+de+mi',
};

export function formatearDistancia(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1).replace('.', ',')} km`;
}
