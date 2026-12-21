/**
 * VOZ (texto a voz con expo-speech): Hestia lee en voz alta la última consulta o una recomendación.
 */
import * as Speech from 'expo-speech';

import type { Consulta } from '@/module/consultas/logica/tipos';
import { ETIQUETA_URGENCIA } from '@/module/consultas/logica/tipos';
import { formatearFecha } from '@/module/consultas/logica/consultaUrl';

/** Arma la frase que se lee (función pura, se prueba con Jest). */
export function textoUltimaConsulta(consulta: Pick<Consulta, 'sintoma' | 'urgencia' | 'es_mayor' | 'recomendacion' | 'creado_en'>): string {
  const fecha = formatearFecha(consulta.creado_en).split(' ')[0];
  const consejo = consulta.es_mayor
    ? 'Recuerda: este síntoma requiere que acudas al médico.'
    : 'Puedes cuidarte en casa, pero si empeoras acude al médico.';
  return [
    `Tu última consulta fue: ${consulta.sintoma}.`,
    fecha ? `La registraste el ${fecha}.` : '',
    `Urgencia ${ETIQUETA_URGENCIA[consulta.urgencia].toLowerCase()}.`,
    consejo,
    consulta.recomendacion,
  ]
    .filter(Boolean)
    .join(' ');
}

export const voz = {
  hablar(texto: string, alTerminar?: () => void) {
    Speech.stop().catch(() => undefined);
    Speech.speak(texto, {
      language: 'es-ES',
      rate: 0.95,
      onDone: alTerminar,
      onStopped: alTerminar,
      onError: alTerminar,
    });
  },
  detener() {
    return Speech.stop().catch(() => undefined);
  },
};
