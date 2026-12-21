/** Tipos de la entidad principal: la Consulta (mismos campos que la API de Django). */
export type Urgencia = 'baja' | 'media' | 'alta';

export interface Consulta {
  id: string;
  sintoma: string;
  especialidad: string;
  urgencia: Urgencia;
  es_mayor: boolean;
  recomendacion: string;
  notas: string;
  /** Respuestas del cuestionario: { "¿Pregunta?": "sí" | "no" }. */
  triaje: Record<string, string>;
  /** Foto en base64 (solo llega en el detalle; la lista trae "tiene_foto"). */
  foto?: string;
  tiene_foto: boolean;
  latitud: number | null;
  longitud: number | null;
  creado_en: string;
  actualizado_en: string;
}

/** Lo que la app envía al crear o editar (id y fechas los pone el servidor). */
export type DatosConsulta = Omit<Consulta, 'id' | 'creado_en' | 'actualizado_en' | 'tiene_foto'>;

/** Respuesta paginada de Django: { count, next, previous, results }. */
export interface Pagina<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface FiltrosConsultas {
  texto?: string;
  urgencia?: Urgencia | null;
  pagina?: number;
}

export const ETIQUETA_URGENCIA: Record<Urgencia, string> = { baja: 'Baja', media: 'Media', alta: 'Alta' };
