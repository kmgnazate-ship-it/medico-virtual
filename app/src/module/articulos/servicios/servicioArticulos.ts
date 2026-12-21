/**
 * BIBLIOTECA DE ARTÍCULOS: los artículos se guardan en Supabase (tabla articulos_articulo) y la app
 * los pide a la API de Django. Se abren dentro de la app con un navegador integrado.
 */
import * as WebBrowser from 'expo-web-browser';

import { peticion } from '@/module/compartido/api/clienteHttp';
import { abrirExterno, actividadExterna } from '@/module/compartido/utilidades/actividadExterna';
import { Colores } from '@/module/compartido/estilos/tema';
import type { Pagina } from '@/module/consultas/logica/tipos';

export type TipoArticulo = 'guia' | 'investigacion';

export interface ArticuloApi {
  id: number;
  titulo: string;
  enfermedad: string;
  sintoma: string;
  resumen: string;
  fuente: string;
  url: string;
  tipo: TipoArticulo;
  tipo_nombre: string;
}

export interface FiltrosArticulos {
  texto?: string;
  sintoma?: string | null;
  tipo?: TipoArticulo | null;
}

/** "?search=...&sintoma=...&tipo=..." (función pura, probada con Jest). */
export function consultaArticulos(filtros: FiltrosArticulos = {}): string {
  const parametros = new URLSearchParams();
  const texto = filtros.texto?.trim();
  if (texto) parametros.set('search', texto);
  if (filtros.sintoma) parametros.set('sintoma', filtros.sintoma);
  if (filtros.tipo) parametros.set('tipo', filtros.tipo);
  const resultado = parametros.toString();
  return resultado ? `?${resultado}` : '';
}

export const servicioArticulos = {
  listar: (filtros?: FiltrosArticulos) => peticion<Pagina<ArticuloApi>>(`/articulos/${consultaArticulos(filtros)}`),
};

/** Abre el artículo dentro de la app (pestaña del navegador con los colores de Hestia). */
export async function abrirArticulo(url: string) {
  actividadExterna.marcar();
  try {
    await WebBrowser.openBrowserAsync(url, {
      toolbarColor: Colores.primario,
      controlsColor: Colores.doradoClaro,
      showTitle: true,
      enableBarCollapsing: true,
    });
  } catch {
    await abrirExterno(url); // Si no hay navegador integrado, se abre el del teléfono.
  }
}
