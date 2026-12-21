/**
 * SERVICIO HTTP DE CONSULTAS: la app NUNCA habla con Supabase; todo pasa por la API de Django.
 * El token lo agrega solo el cliente HTTP compartido.
 */
import { peticion } from '@/module/compartido/api/clienteHttp';

import type { Consulta, DatosConsulta, FiltrosConsultas, Pagina } from '@/module/consultas/logica/tipos';
import { armarConsulta } from '@/module/consultas/logica/consultaUrl';

const ruta = (id: string) => `/consultas/${encodeURIComponent(id)}/`;

export const servicioConsultas = {
  listar: (filtros?: FiltrosConsultas) => peticion<Pagina<Consulta>>(`/consultas/${armarConsulta(filtros)}`),
  obtener: (id: string) => peticion<Consulta>(ruta(id)),
  crear: (datos: DatosConsulta) => peticion<Consulta>('/consultas/', { metodo: 'POST', cuerpo: datos }),
  actualizar: (id: string, datos: Partial<DatosConsulta>) =>
    peticion<Consulta>(ruta(id), { metodo: 'PATCH', cuerpo: datos }),
  eliminar: (id: string) => peticion<void>(ruta(id), { metodo: 'DELETE' }),
};

export type ServicioConsultas = typeof servicioConsultas;
