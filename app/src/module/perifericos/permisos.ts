/** Estados de un permiso del teléfono (lógica pura, se prueba con Jest). */
export type EstadoPermiso = 'concedido' | 'denegado' | 'bloqueado';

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
