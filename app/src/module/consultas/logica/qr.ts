/**
 * LECTOR DE CÓDIGOS QR: decide qué hacer con el texto escaneado (lógica pura, probada con Jest).
 *  - "hestia:sintoma:fiebre" o "hestia://sintoma/fiebre" -> abre la evaluación de ese síntoma.
 *  - Un enlace http(s)                                  -> ofrece abrirlo en el navegador.
 *  - Texto que menciona un síntoma ("tengo fiebre")      -> sugiere evaluar ese síntoma.
 *  - Cualquier otro texto                               -> se puede usar como nota de la consulta.
 */
import { SINTOMAS_CATALOGO, type SintomaCatalogo } from '@/module/consultas/logica/sintomasData';

export type ResultadoQr =
  | { tipo: 'sintoma'; sintoma: SintomaCatalogo; texto: string }
  | { tipo: 'url'; url: string }
  | { tipo: 'texto'; texto: string };

/** Quita tildes y pasa a minúsculas para comparar. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function interpretarQr(contenido: string, catalogo = SINTOMAS_CATALOGO): ResultadoQr {
  const texto = contenido.trim().slice(0, 500);
  const codigo = /^hestia:(?:\/\/)?sintoma[:/]([\w-]+)$/i.exec(texto);
  if (codigo) {
    const sintoma = catalogo.find((s) => s.id === codigo[1].toLowerCase());
    if (sintoma) return { tipo: 'sintoma', sintoma, texto };
  }
  if (/^https?:\/\/\S+$/i.test(texto)) return { tipo: 'url', url: texto };

  const normal = normalizar(texto);
  const sintoma = catalogo.find((s) => s.palabrasClave.some((clave) => new RegExp(`\\b${clave}`).test(normal)));
  if (sintoma) return { tipo: 'sintoma', sintoma, texto };
  return { tipo: 'texto', texto };
}

/** Texto que lleva el QR de cada síntoma (para imprimir los códigos de prueba). */
export const codigoQrDeSintoma = (id: string) => `hestia:sintoma:${id}`;
