/**
 * PERMISOS DEL TELÉFONO con aviso previo en español.
 *
 * Flujo (como las apps profesionales):
 *  1. Se CONSULTA el permiso sin mostrar nada. Si ya está concedido, se continúa al instante.
 *  2. Si falta, primero se muestra un AVISO de Hestia en español que explica para qué se usa
 *     ("No aceptar" / "Aceptar").
 *  3. Solo si acepta, aparece el diálogo del sistema ("Mientras la app está en uso", etc.).
 *  4. Si el permiso quedó bloqueado ("No volver a preguntar"), se indica ir a Ajustes.
 */
import { Alert } from 'react-native';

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

/** Los tres pasos de un permiso (inyectables para probarlos sin teléfono). */
export interface PasosPermiso {
  consultar(): Promise<EstadoActual>;
  explicar(): Promise<boolean>;
  solicitar(): Promise<EstadoActual>;
}

export async function pedirPermiso(pasos: PasosPermiso): Promise<EstadoPermiso> {
  const actual = await pasos.consultar();
  if (actual.concedido) return 'concedido';
  if (!actual.puedePreguntar) return 'bloqueado';
  if (!(await pasos.explicar())) return 'rechazado';
  const respuesta = await pasos.solicitar();
  return traducirPermiso(respuesta.concedido, respuesta.puedePreguntar);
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
