/**
 * CATÁLOGO DE SÍNTOMAS (orientación general, NO reemplaza a un médico).
 * Al evaluar uno, la app lo guarda como Consulta en la API.
 */
import type { Urgencia } from './tipos';

export interface SintomaCatalogo {
  id: string;
  sintoma: string;
  especialidad: string;
  urgencia: Urgencia;
  esMayor: boolean;
  recomendacion: string;
}

export const SINTOMAS_CATALOGO: SintomaCatalogo[] = [
  {
    id: 'gripe',
    sintoma: 'Gripe leve o congestión nasal',
    especialidad: 'Medicina General',
    urgencia: 'baja',
    esMayor: false,
    recomendacion:
      'Descansa, toma abundantes líquidos y mantente abrigado. Si los síntomas duran más de 7 días o aparece fiebre alta, acude a un médico.',
  },
  {
    id: 'estomago',
    sintoma: 'Dolor de estómago leve',
    especialidad: 'Gastroenterología',
    urgencia: 'baja',
    esMayor: false,
    recomendacion:
      'Consume una dieta blanda (arroz, manzana, tostadas) y bebe agua en pequeños sorbos. Si el dolor aumenta o hay vómitos persistentes, acude a un médico.',
  },
  {
    id: 'cabeza',
    sintoma: 'Dolor de cabeza por tensión',
    especialidad: 'Medicina General',
    urgencia: 'baja',
    esMayor: false,
    recomendacion:
      'Descansa en un lugar tranquilo con poca luz, bebe un vaso grande de agua y realiza estiramientos suaves de cuello.',
  },
  {
    id: 'fiebre',
    sintoma: 'Fiebre alta (> 39°C) persistente',
    especialidad: 'Urgencias / Medicina Interna',
    urgencia: 'alta',
    esMayor: true,
    recomendacion:
      'Síntoma mayor: requiere valoración médica presencial inmediata. Acude a un centro de salud u hospital.',
  },
  {
    id: 'pecho',
    sintoma: 'Dolor intenso en el pecho o falta de aire',
    especialidad: 'Cardiología / Emergencias',
    urgencia: 'alta',
    esMayor: true,
    recomendacion:
      'Síntoma mayor: llama de inmediato al 911 o acude a emergencias. No conduzcas tú mismo.',
  },
  {
    id: 'abdominal',
    sintoma: 'Dolor abdominal agudo e intenso',
    especialidad: 'Emergencias / Cirugía General',
    urgencia: 'alta',
    esMayor: true,
    recomendacion:
      'Síntoma mayor: acude a emergencias lo antes posible. No tomes analgésicos sin indicación médica para no ocultar los síntomas.',
  },
];
