/**
 * LÓGICA PURA DEL CIERRE POR INACTIVIDAD.
 * Un temporizador que se reinicia con cada toque; si pasa el tiempo límite sin
 * interacción, llama a "alVencer" (que cierra la sesión). El reloj se inyecta para probarlo.
 */
export interface Reloj {
  ahora(): number;
  programar(fn: () => void, ms: number): unknown;
  cancelar(id: unknown): void;
}

export const relojReal: Reloj = {
  ahora: () => Date.now(),
  programar: (fn, ms) => setTimeout(fn, ms),
  cancelar: (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
};

/** Minutos configurados (EXPO_PUBLIC_INACTIVIDAD_MIN), 5 por defecto, mínimo 1. */
export function minutosInactividad(valor = process.env.EXPO_PUBLIC_INACTIVIDAD_MIN): number {
  const minutos = Number(valor);
  return Number.isFinite(minutos) && minutos >= 1 ? minutos : 5;
}

/** Segundos con la app en segundo plano antes de cerrar la sesión (EXPO_PUBLIC_SEGUNDO_PLANO_SEG, 15 por defecto). */
export function segundosSegundoPlano(valor = process.env.EXPO_PUBLIC_SEGUNDO_PLANO_SEG): number {
  const segundos = Number(valor);
  return Number.isFinite(segundos) && segundos >= 5 ? segundos : 15;
}

/** ¿La app estuvo minimizada más tiempo del permitido? (función pura). */
export function excedioSegundoPlano(salida: number | null, ahora: number, limiteMs: number): boolean {
  return salida !== null && ahora - salida >= limiteMs;
}

export function crearTemporizadorInactividad(limiteMs: number, alVencer: () => void, reloj: Reloj = relojReal) {
  let id: unknown = null;
  let ultimaActividad = reloj.ahora();
  let activo = false;

  const cancelar = () => {
    if (id !== null) reloj.cancelar(id);
    id = null;
  };

  const vencer = () => {
    activo = false;
    id = null;
    alVencer();
  };

  /** El usuario tocó la pantalla: se reinicia la cuenta. */
  const registrarActividad = () => {
    if (!activo) return;
    ultimaActividad = reloj.ahora();
    cancelar();
    id = reloj.programar(vencer, limiteMs);
  };

  return {
    /** Empieza a contar (al iniciar sesión). */
    iniciar() {
      activo = true;
      registrarActividad();
    },
    registrarActividad,
    /**
     * La app vuelve del segundo plano (los temporizadores no corren con la app minimizada):
     * si ya pasó el límite se cierra la sesión; si no, se sigue contando.
     */
    alVolverAlFrente() {
      if (!activo) return;
      if (reloj.ahora() - ultimaActividad >= limiteMs) {
        cancelar();
        vencer();
      } else {
        registrarActividad();
      }
    },
    detener() {
      activo = false;
      cancelar();
    },
  };
}
