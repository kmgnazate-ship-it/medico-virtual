/**
 * CUESTIONARIO DE SÍNTOMAS (TRIAJE) — lógica pura, se prueba con Jest.
 *
 * Las preguntas CAMBIAN según el síntoma elegido y el sexo (a un hombre no se le pregunta por embarazo).
 * Con las respuestas decide uno de tres niveles:
 *  - emergencia: señales de alarma -> llamar al 911 / ir a emergencias ya.
 *  - medico: hay que ver a un profesional; Hestia NO puede tratarlo correctamente.
 *  - casa: se puede cuidar en casa con medidas generales, vigilando si empeora.
 * Es orientación general, no un diagnóstico.
 */
import type { SintomaCatalogo } from '@/module/consultas/logica/sintomasData';
import type { Urgencia } from '@/module/consultas/logica/tipos';

export type NivelTriaje = 'emergencia' | 'medico' | 'casa';
export type Sexo = 'hombre' | 'mujer';

export interface PreguntaTriaje {
  id: string;
  texto: string;
  /** Si la respuesta es "sí", ¿a qué nivel sube como mínimo? */
  siEsSi: Exclude<NivelTriaje, 'casa'>;
  /** Solo para estos síntomas (si no se indica, es para todos). */
  sintomas?: string[];
  /** Solo se pregunta a mujeres. */
  soloMujer?: boolean;
}

/** Banco de preguntas: primero las propias de cada síntoma, luego las generales. */
export const BANCO_PREGUNTAS: PreguntaTriaje[] = [
  // --- Propias de cada síntoma ---
  { id: 'garganta', texto: '¿Tienes placas blancas en la garganta o un dolor de oído fuerte?', siEsSi: 'medico', sintomas: ['gripe'] },
  { id: 'silbido', texto: '¿Sientes un silbido en el pecho al respirar?', siEsSi: 'medico', sintomas: ['gripe'] },
  { id: 'vomito', texto: '¿Vomitas todo lo que comes o bebes?', siEsSi: 'medico', sintomas: ['estomago'] },
  { id: 'diarrea', texto: '¿Tienes diarrea con sangre o más de 6 veces al día?', siEsSi: 'medico', sintomas: ['estomago'] },
  { id: 'peor', texto: '¿Es el peor dolor de cabeza de tu vida y empezó de golpe?', siEsSi: 'emergencia', sintomas: ['cabeza'] },
  { id: 'neuro', texto: '¿Tienes visión doble, debilidad en un lado del cuerpo o dificultad para hablar?', siEsSi: 'emergencia', sintomas: ['cabeza'] },
  { id: 'manchas', texto: '¿Tienes manchas en la piel que no desaparecen al presionarlas?', siEsSi: 'emergencia', sintomas: ['fiebre'] },
  { id: 'cuello', texto: '¿Tienes el cuello rígido o mucha somnolencia?', siEsSi: 'emergencia', sintomas: ['fiebre', 'cabeza'] },
  { id: 'irradia', texto: '¿El dolor se extiende al brazo, al cuello o a la mandíbula?', siEsSi: 'emergencia', sintomas: ['pecho'] },
  { id: 'sudor', texto: '¿Tienes sudor frío, náuseas o mareo junto con el dolor?', siEsSi: 'emergencia', sintomas: ['pecho'] },
  { id: 'derecha', texto: '¿El dolor está en la parte baja derecha del abdomen?', siEsSi: 'medico', sintomas: ['abdominal', 'estomago'] },
  { id: 'duro', texto: '¿Tu abdomen está duro o duele mucho al tocarlo?', siEsSi: 'emergencia', sintomas: ['abdominal'] },
  // --- Generales ---
  { id: 'respirar', texto: '¿Te cuesta respirar o sientes un dolor fuerte en el pecho?', siEsSi: 'emergencia' },
  { id: 'conciencia', texto: '¿Has tenido desmayos, confusión o convulsiones?', siEsSi: 'emergencia' },
  { id: 'sangrado', texto: '¿Tienes sangrado abundante o vómito con sangre?', siEsSi: 'emergencia' },
  { id: 'fiebre', texto: '¿Tienes fiebre de más de 39 °C o que dura más de 3 días?', siEsSi: 'medico' },
  { id: 'dolor', texto: '¿El dolor es intenso (7 de 10 o más)?', siEsSi: 'medico' },
  { id: 'duracion', texto: '¿Los síntomas empeoran o no mejoran después de 3 días?', siEsSi: 'medico' },
  { id: 'riesgo', texto: '¿Tienes más de 65 años o una enfermedad crónica (diabetes, presión alta, asma…)?', siEsSi: 'medico' },
  { id: 'embarazo', texto: '¿Estás embarazada o podrías estarlo?', siEsSi: 'medico', soloMujer: true },
];

/** Las preguntas que le tocan a esta persona según su síntoma y su sexo. */
export function preguntasPara(sintomaId: string, sexo: Sexo, banco = BANCO_PREGUNTAS): PreguntaTriaje[] {
  return banco.filter(
    (p) => (!p.sintomas || p.sintomas.includes(sintomaId)) && (!p.soloMujer || sexo === 'mujer'),
  );
}

/** Compatibilidad: preguntas generales (las que no dependen del síntoma ni del sexo). */
export const PREGUNTAS_TRIAJE = BANCO_PREGUNTAS.filter((p) => !p.sintomas && !p.soloMujer);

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

/** Respuestas en texto para guardarlas en la API: { "Sexo": "mujer", "¿Pregunta?": "sí" | "no" }. */
export function respuestasParaGuardar(
  respuestas: Respuestas,
  preguntas = PREGUNTAS_TRIAJE,
  sexo?: Sexo,
): Record<string, string> {
  const resultado: Record<string, string> = sexo ? { Sexo: sexo === 'mujer' ? 'Mujer' : 'Hombre' } : {};
  for (const p of preguntas) {
    if (typeof respuestas[p.id] === 'boolean') resultado[p.texto] = respuestas[p.id] ? 'sí' : 'no';
  }
  return resultado;
}

/** La fogata de Hestia: encendida = estás bien, a medias = estable, apagada = estado grave. */
export type EstadoFogata = 'encendida' | 'media' | 'apagada';

export function fogataDeNivel(nivel: NivelTriaje): EstadoFogata {
  return nivel === 'casa' ? 'encendida' : nivel === 'medico' ? 'media' : 'apagada';
}

/** Para consultas guardadas (solo se conoce la urgencia). */
export function fogataDeUrgencia(urgencia: Urgencia): EstadoFogata {
  return urgencia === 'baja' ? 'encendida' : urgencia === 'media' ? 'media' : 'apagada';
}

export const MENSAJE_FOGATA: Record<EstadoFogata, string> = {
  encendida: 'La llama de Hestia arde con fuerza: estás bien.',
  media: 'La llama está a media luz: estás estable, pero necesitas ver a un médico.',
  apagada: 'La llama se apagó: tu estado es grave. Busca ayuda ahora.',
};
