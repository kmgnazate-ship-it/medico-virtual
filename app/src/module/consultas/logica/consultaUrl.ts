/** Convierte los filtros en "?search=...&urgencia=...&page=..." (función pura, se prueba con Jest). */
import type { FiltrosConsultas } from '@/module/consultas/logica/tipos';

export function armarConsulta(filtros: FiltrosConsultas = {}): string {
  const parametros = new URLSearchParams();
  const texto = filtros.texto?.trim();
  if (texto) parametros.set('search', texto);
  if (filtros.urgencia) parametros.set('urgencia', filtros.urgencia);
  if (filtros.pagina && filtros.pagina > 1) parametros.set('page', String(filtros.pagina));
  const consulta = parametros.toString();
  return consulta ? `?${consulta}` : '';
}

/** Enlace de Google Maps para un punto (para "Ver en el mapa"). */
export function enlaceMapa(latitud: number, longitud: number): string {
  return `https://www.google.com/maps?q=${latitud},${longitud}`;
}

/** Fecha legible: "20/12/2026 18:42". */
export function formatearFecha(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '';
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${dos(fecha.getDate())}/${dos(fecha.getMonth() + 1)}/${fecha.getFullYear()} ${dos(fecha.getHours())}:${dos(fecha.getMinutes())}`;
}
