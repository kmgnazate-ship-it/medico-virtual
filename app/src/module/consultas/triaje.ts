/**
 * CUESTIONARIO DE SÍNTOMAS (TRIAJE) — lógica pura, se prueba con Jest.
 *
 * Con las respuestas decide uno de tres niveles:
 *  - emergencia: señales de alarma -> llamar al 911 / ir a emergencias ya.
 *  - medico: hay que ver a un profesional; Hestia NO puede tratarlo correctamente.
 *  - casa: se puede cuidar en casa con medidas generales, vigilando si empeora.
 *
 * IMPORTANTE: es orientación general, no un diagnóstico.
 */
import type { SintomaCatalogo } from './sintomasData';
import type { Urgencia } from './tipos';

export type NivelTriaje = 'emergencia' | 'medico' | 'casa';

export interface PreguntaTriaje {
  id: string;
  texto: string;
  /** Si la respuesta es "sí", ¿a qué nivel sube como mínimo? */
  siEsSi: Exclude<NivelTriaje, 'casa'>;
}

export const PREGUNTAS_TRIAJE: PreguntaTriaje[] = [
  { id: 'respirar', texto: '¿Te cuesta respirar o sientes un dolor fuerte en el pecho?', siEsSi: 'emergencia' },
  { id: 'conciencia', texto: '¿Has tenido desmayos, confusión o convulsiones?', siEsSi: 'emergencia' },
  { id: 'sangrado', texto: '¿Tienes sangrado abundante o vómito con sangre?', siEsSi: 'emergencia' },
  { id: 'fiebre', texto: '¿Tienes fiebre de más de 39 °C o que dura más de 3 días?', siEsSi: 'medico' },
  { id: 'dolor', texto: '¿El dolor es intenso (7 de 10 o más)?', siEsSi: 'medico' },
  { id: 'duracion', texto: '¿Los síntomas empeoran o no mejoran después de 3 días?', siEsSi: 'medico' },
  {
    id: 'riesgo',
    texto: '¿Estás embarazada, tienes más de 65 años o una enfermedad crónica (diabetes, presión alta, asma…)?',
    siEsSi: 'medico',
  },
];

/** true = "sí", false = "no", undefined = sin responder. */
export type Respuestas = Record<string, boolean | undefined>;

export interface ResultadoTriaje {
  nivel: NivelTriaje;
  titulo: string;
  mensaje: string;
  urgencia: Urgencia;
  esMayor: boolean;
}

export function todasRespondidas(respuestas: Respuestas, preguntas = PREGUNTAS_TRIAJE): boolean {
  return preguntas.every((p) => typeof respuestas[p.id] === 'boolean');
}

export function evaluarTriaje(
  sintoma: SintomaCatalogo,
  respuestas: Respuestas,
  preguntas = PREGUNTAS_TRIAJE,
): ResultadoTriaje {
  const afirmativas = preguntas.filter((p) => respuestas[p.id] === true);

  if (afirmativas.some((p) => p.siEsSi === 'emergencia')) {
    return {
      nivel: 'emergencia',
      titulo: '🚨 Emergencia: busca ayuda ahora',
      mensaje:
        'Tus respuestas muestran señales de alarma. Llama de inmediato al 911 o acude a emergencias. No esperes ni intentes tratarlo en casa.',
      urgencia: 'alta',
      esMayor: true,
    };
  }

  if (sintoma.esMayor || afirmativas.length > 0) {
    return {
      nivel: 'medico',
      titulo: '🩺 Debes acudir al médico',
      mensaje:
        'Este caso necesita la valoración de un profesional de la salud. Hestia no puede tratarlo de forma correcta: acude a un médico o centro de salud lo antes posible y no te automediques.',
      urgencia: sintoma.esMayor ? 'alta' : 'media',
      esMayor: true,
    };
  }

  return {
    nivel: 'casa',
    titulo: '🏠 Puedes cuidarte en casa',
    mensaje:
      'Por ahora no hay señales de alarma. Descansa, hidrátate y sigue las recomendaciones. Si usas un medicamento de venta libre, respeta la etiqueta o pregunta al farmacéutico. Si empeoras o no mejoras en 3 días, acude al médico.',
    urgencia: 'baja',
    esMayor: false,
  };
}

/** Respuestas en texto para guardarlas en la API: { "¿Pregunta?": "sí" | "no" }. */
export function respuestasParaGuardar(respuestas: Respuestas, preguntas = PREGUNTAS_TRIAJE): Record<string, string> {
  const resultado: Record<string, string> = {};
  for (const p of preguntas) {
    if (typeof respuestas[p.id] === 'boolean') resultado[p.texto] = respuestas[p.id] ? 'sí' : 'no';
  }
  return resultado;
}
