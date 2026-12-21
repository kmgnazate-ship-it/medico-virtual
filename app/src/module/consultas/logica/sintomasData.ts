/**
 * CATÁLOGO DE SÍNTOMAS (orientación general, NO reemplaza a un médico).
 * Cada síntoma trae:
 *  - guia: cuidados generales (en casa si es leve, mientras llegas a la atención si es grave).
 *  - articulos: lecturas confiables (MedlinePlus en español, de la Biblioteca Nacional de
 *    Medicina de EE. UU.) y una búsqueda de estudios científicos en PubMed.
 *  - palabrasClave: para reconocer el síntoma al escanear un código QR con texto libre.
 */
import type { Urgencia } from '@/module/consultas/logica/tipos';

export interface Articulo {
  titulo: string;
  fuente: string;
  url: string;
}

export interface SintomaCatalogo {
  id: string;
  sintoma: string;
  especialidad: string;
  urgencia: Urgencia;
  esMayor: boolean;
  recomendacion: string;
  guia: string[];
  articulos: Articulo[];
  palabrasClave: string[];
}

const pubmed = (terminos: string) => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(terminos).replace(/%20/g, '+')}`;

export const SINTOMAS_CATALOGO: SintomaCatalogo[] = [
  {
    id: 'gripe',
    sintoma: 'Gripe leve o congestión nasal',
    especialidad: 'Medicina General',
    urgencia: 'baja',
    esMayor: false,
    recomendacion:
      'Descansa, toma abundantes líquidos y mantente abrigado. Si los síntomas duran más de 7 días o aparece fiebre alta, acude a un médico.',
    guia: [
      'Descansa y duerme bien: el cuerpo se recupera mejor.',
      'Bebe agua, sopas o infusiones tibias durante el día.',
      'Inhalar vapor de agua tibia o usar suero fisiológico nasal alivia la congestión.',
      'Lávate las manos y cúbrete al toser para no contagiar a tu familia.',
      'Acude al médico si te falta el aire, la fiebre supera 39 °C o no mejoras en 7 a 10 días.',
    ],
    articulos: [
      { titulo: 'Resfrío: síntomas, cuidados y cuándo consultar', fuente: 'MedlinePlus en español', url: 'https://medlineplus.gov/spanish/commoncold.html' },
      { titulo: 'Fiebre: qué hacer en casa', fuente: 'MedlinePlus en español', url: 'https://medlineplus.gov/spanish/fever.html' },
      { titulo: 'Estudios sobre el tratamiento del resfriado común', fuente: 'PubMed', url: pubmed('common cold symptomatic treatment') },
    ],
    palabrasClave: ['gripe', 'resfriado', 'resfrio', 'congestion', 'mocos', 'nariz'],
  },
  {
    id: 'estomago',
    sintoma: 'Dolor de estómago leve',
    especialidad: 'Gastroenterología',
    urgencia: 'baja',
    esMayor: false,
    recomendacion:
      'Consume una dieta blanda (arroz, manzana, tostadas) y bebe agua en pequeños sorbos. Si el dolor aumenta o hay vómitos persistentes, acude a un médico.',
    guia: [
      'Come porciones pequeñas de alimentos blandos (arroz, plátano, tostadas, manzana).',
      'Evita grasas, frituras, picante, café y alcohol mientras te recuperas.',
      'Bebe agua en sorbos pequeños y frecuentes.',
      'No te acuestes justo después de comer; espera al menos 2 horas.',
      'Acude al médico si el dolor es fuerte, hay sangre, fiebre o vómitos que no paran.',
    ],
    articulos: [
      { titulo: 'Indigestión: causas y cuidados', fuente: 'MedlinePlus en español', url: 'https://medlineplus.gov/spanish/indigestion.html' },
      { titulo: 'Dolor abdominal: cuándo es una señal de alarma', fuente: 'MedlinePlus en español', url: 'https://medlineplus.gov/spanish/abdominalpain.html' },
      { titulo: 'Estudios sobre la dispepsia (indigestión)', fuente: 'PubMed', url: pubmed('functional dyspepsia management') },
    ],
    palabrasClave: ['estomago', 'indigestion', 'gastritis', 'acidez', 'barriga', 'panza'],
  },
  {
    id: 'cabeza',
    sintoma: 'Dolor de cabeza por tensión',
    especialidad: 'Medicina General',
    urgencia: 'baja',
    esMayor: false,
    recomendacion:
      'Descansa en un lugar tranquilo con poca luz, bebe un vaso grande de agua y realiza estiramientos suaves de cuello.',
    guia: [
      'Descansa en un lugar tranquilo, con poca luz y sin ruido.',
      'Bebe agua: la deshidratación empeora el dolor de cabeza.',
      'Haz pausas de la pantalla cada hora y cuida tu postura.',
      'Una compresa tibia en cuello y hombros relaja los músculos tensos.',
      'Acude al médico si el dolor es súbito y muy fuerte, viene con fiebre y cuello rígido, tras un golpe o con problemas para ver o hablar.',
    ],
    articulos: [
      { titulo: 'Dolor de cabeza: tipos y cuidados', fuente: 'MedlinePlus en español', url: 'https://medlineplus.gov/spanish/headache.html' },
      { titulo: 'Estudios sobre el tratamiento de la cefalea tensional', fuente: 'PubMed', url: pubmed('tension-type headache treatment') },
    ],
    palabrasClave: ['cabeza', 'cefalea', 'jaqueca', 'migrana', 'tension'],
  },
  {
    id: 'fiebre',
    sintoma: 'Fiebre alta (> 39°C) persistente',
    especialidad: 'Urgencias / Medicina Interna',
    urgencia: 'alta',
    esMayor: true,
    recomendacion:
      'Síntoma mayor: requiere valoración médica presencial inmediata. Acude a un centro de salud u hospital.',
    guia: [
      'Acude hoy mismo a un centro de salud: Hestia no puede tratar este caso.',
      'Mientras tanto, bebe líquidos y usa ropa ligera.',
      'Anota desde cuándo tienes fiebre y la temperatura más alta: ayuda al médico.',
      'Ve acompañado si te sientes débil o mareado.',
    ],
    articulos: [
      { titulo: 'Fiebre: cuándo buscar atención médica', fuente: 'MedlinePlus en español', url: 'https://medlineplus.gov/spanish/fever.html' },
      { titulo: 'Estudios sobre fiebre en adultos', fuente: 'PubMed', url: pubmed('fever adults evaluation management') },
    ],
    palabrasClave: ['fiebre', 'calentura', 'temperatura'],
  },
  {
    id: 'pecho',
    sintoma: 'Dolor intenso en el pecho o falta de aire',
    especialidad: 'Cardiología / Emergencias',
    urgencia: 'alta',
    esMayor: true,
    recomendacion: 'Síntoma mayor: llama de inmediato al 911 o acude a emergencias. No conduzcas tú mismo.',
    guia: [
      'Llama al 911 ahora o pide que alguien te lleve a emergencias.',
      'No conduzcas tú mismo y no te quedes solo.',
      'Siéntate y mantén la calma mientras llega la ayuda.',
      'Lleva tu cédula y la lista de medicamentos que tomas.',
    ],
    articulos: [
      { titulo: 'Dolor de pecho: señales de emergencia', fuente: 'MedlinePlus en español', url: 'https://medlineplus.gov/spanish/chestpain.html' },
      { titulo: 'Estudios sobre la evaluación del dolor torácico agudo', fuente: 'PubMed', url: pubmed('acute chest pain emergency evaluation') },
    ],
    palabrasClave: ['pecho', 'torax', 'corazon', 'respirar', 'aire', 'ahogo'],
  },
  {
    id: 'abdominal',
    sintoma: 'Dolor abdominal agudo e intenso',
    especialidad: 'Emergencias / Cirugía General',
    urgencia: 'alta',
    esMayor: true,
    recomendacion:
      'Síntoma mayor: acude a emergencias lo antes posible. No tomes analgésicos sin indicación médica para no ocultar los síntomas.',
    guia: [
      'Acude a emergencias lo antes posible.',
      'No tomes analgésicos ni laxantes sin indicación médica: pueden ocultar el problema.',
      'Evita comer hasta que te valore un médico.',
      'Fíjate dónde duele más y desde cuándo: ayuda al diagnóstico.',
    ],
    articulos: [
      { titulo: 'Dolor abdominal: cuándo es una emergencia', fuente: 'MedlinePlus en español', url: 'https://medlineplus.gov/spanish/abdominalpain.html' },
      { titulo: 'Estudios sobre el dolor abdominal agudo en emergencias', fuente: 'PubMed', url: pubmed('acute abdominal pain emergency department') },
    ],
    palabrasClave: ['abdominal', 'abdomen', 'apendice', 'apendicitis', 'colico'],
  },
];

/** Busca un síntoma por su nombre (para el detalle de una consulta guardada). */
export function buscarSintomaPorNombre(nombre: string): SintomaCatalogo | undefined {
  return SINTOMAS_CATALOGO.find((s) => s.sintoma === nombre);
}
