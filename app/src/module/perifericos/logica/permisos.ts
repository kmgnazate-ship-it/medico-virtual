/**
 * PERMISOS DEL TELÉFONO con aviso previo en español.
 *
 * Flujo (como las apps profesionales):
 *  1. Se CONSULTA el permiso sin mostrar nada.
 *  2. La PRIMERA vez que se usa cada función (y siempre que falte el permiso) se muestra un AVISO
 *     de Hestia en español que explica para qué se usa ("No aceptar" / "Aceptar").
 *     Si el permiso ya estaba concedido y el aviso ya se aceptó antes, se continúa al instante.
 *  3. Solo si acepta, aparece el diálogo del sistema ("Mientras la app está en uso", etc.).
 *  4. Si el permiso quedó bloqueado ("No volver a preguntar"), se indica ir a Ajustes.
 */
import * as SecureStore from 'expo-secure-store';
import { Alert } from 'react-native';

import { actividadExterna } from '@/module/compartido/utilidades/actividadExterna';

export type EstadoPermiso = 'concedido' | 'denegado' | 'bloqueado' | 'rechazado';
export type TipoPermiso = 'ubicacion' | 'camara' | 'galeria';

/** canAskAgain=false significa que el usuario marcó "No volver a preguntar". */
export function traducirPermiso(concedido: boolean, puedePreguntarDeNuevo: boolean): EstadoPermiso {
  if (concedido) return 'concedido';
  return puedePreguntarDeNuevo ? 'denegado' : 'bloqueado';
}

export class ErrorPeriferico extends Error {
  /** true = la única solución es ir a los Ajustes del teléfono. */
  irAAjustes: boolean;

  constructor(mensaje: string, irAAjustes = false) {
    super(mensaje);
    this.name = 'ErrorPeriferico';
    this.irAAjustes = irAAjustes;
  }
}

export interface EstadoActual {
  concedido: boolean;
  puedePreguntar: boolean;
}

/** Los pasos de un permiso (inyectables para probarlos sin teléfono). */
export interface PasosPermiso {
  consultar(): Promise<EstadoActual>;
  explicar(): Promise<boolean>;
  solicitar(): Promise<EstadoActual>;
  /** ¿El usuario ya aceptó antes el aviso de Hestia para esta función? */
  avisoVisto?(): Promise<boolean>;
  marcarAvisoVisto?(): Promise<void>;
}

export async function pedirPermiso(pasos: PasosPermiso): Promise<EstadoPermiso> {
  const actual = await pasos.consultar();
  const visto = pasos.avisoVisto ? await pasos.avisoVisto() : true;
  if (actual.concedido && visto) return 'concedido';
  if (!actual.concedido && !actual.puedePreguntar) return 'bloqueado';
  if (!(await pasos.explicar())) return 'rechazado';
  await pasos.marcarAvisoVisto?.();
  if (actual.concedido) return 'concedido';
  const respuesta = await pasos.solicitar();
  return traducirPermiso(respuesta.concedido, respuesta.puedePreguntar);
}

/** Recuerda (en el almacén seguro) que el usuario aceptó el aviso de una función. */
export function recordarAviso(tipo: TipoPermiso): Pick<PasosPermiso, 'avisoVisto' | 'marcarAvisoVisto'> {
  const clave = `hestia.aviso.${tipo}`;
  return {
    avisoVisto: async () => (await SecureStore.getItemAsync(clave).catch(() => null)) === 'si',
    marcarAvisoVisto: async () => {
      await SecureStore.setItemAsync(clave, 'si').catch(() => undefined);
    },
  };
}

/** El diálogo del sistema también saca un momento la app: no debe contar como "salir". */
export async function solicitarSinBloqueo<T>(solicitud: () => Promise<T>): Promise<T> {
  actividadExterna.marcar();
  return solicitud();
}

export const AVISOS: Record<TipoPermiso, { titulo: string; mensaje: string }> = {
  ubicacion: {
    titulo: 'Habilitar ubicación (GPS)',
    mensaje:
      'Para guardar dónde registraste la consulta y encontrar el centro de emergencias más cercano, Hestia necesita tu ubicación. Si no aceptas, se cancelará esta acción.',
  },
  camara: {
    titulo: 'Habilitar cámara',
    mensaje:
      'Para tomar una foto del síntoma o escanear códigos QR, Hestia necesita usar la cámara. Si no aceptas, se cancelará esta acción.',
  },
  galeria: {
    titulo: 'Habilitar galería',
    mensaje:
      'Para elegir una foto de tu galería y adjuntarla a la consulta, Hestia necesita permiso de fotos. Si no aceptas, se cancelará esta acción.',
  },
};

/** Muestra el aviso en español y espera la respuesta. */
export function explicarPermiso(tipo: TipoPermiso): Promise<boolean> {
  const { titulo, mensaje } = AVISOS[tipo];
  return new Promise((resolver) => {
    Alert.alert(
      titulo,
      mensaje,
      [
        { text: 'No aceptar', style: 'cancel', onPress: () => resolver(false) },
        { text: 'Aceptar', onPress: () => resolver(true) },
      ],
      { cancelable: true, onDismiss: () => resolver(false) },
    );
  });
}

/** Espera una promesa como máximo "ms" milisegundos. */
export function conLimite<T>(promesa: Promise<T>, ms: number, mensaje: string): Promise<T> {
  return new Promise((resolver, rechazar) => {
    const temporizador = setTimeout(() => rechazar(new Error(mensaje)), ms);
    promesa.then(
      (valor) => {
        clearTimeout(temporizador);
        resolver(valor);
      },
      (error: unknown) => {
        clearTimeout(temporizador);
        rechazar(error);
      },
    );
  });
}
