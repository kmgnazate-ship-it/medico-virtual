/** Convierte cualquier error en un texto comprensible para el usuario. */
export function mensajeDeError(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Ocurrió un error inesperado. Intenta de nuevo.';
}
