/** Pruebas del flujo de permisos con aviso previo en español (sin teléfono: pasos falsos). */
import { AVISOS, conLimite, pedirPermiso, type PasosPermiso } from '@/module/perifericos/logica/permisos';

const pasos = (
  actual: { concedido: boolean; puedePreguntar: boolean },
  aceptaAviso: boolean,
  sistema = { concedido: true, puedePreguntar: true },
) => {
  const p: PasosPermiso & { explicar: jest.Mock; solicitar: jest.Mock } = {
    consultar: async () => actual,
    explicar: jest.fn(async () => aceptaAviso),
    solicitar: jest.fn(async () => sistema),
  };
  return p;
};

describe('permisos con aviso en español', () => {
  it('si ya estaba concedido continúa al instante, sin avisos', async () => {
    const p = pasos({ concedido: true, puedePreguntar: true }, true);
    await expect(pedirPermiso(p)).resolves.toBe('concedido');
    expect(p.explicar).not.toHaveBeenCalled();
    expect(p.solicitar).not.toHaveBeenCalled();
  });

  it('primero muestra el aviso; si acepta, aparece el diálogo del sistema', async () => {
    const p = pasos({ concedido: false, puedePreguntar: true }, true);
    await expect(pedirPermiso(p)).resolves.toBe('concedido');
    expect(p.explicar).toHaveBeenCalledTimes(1);
    expect(p.solicitar).toHaveBeenCalledTimes(1);
  });

  it('si elige "No aceptar" no se muestra el diálogo del sistema', async () => {
    const p = pasos({ concedido: false, puedePreguntar: true }, false);
    await expect(pedirPermiso(p)).resolves.toBe('rechazado');
    expect(p.solicitar).not.toHaveBeenCalled();
  });

  it('bloqueado ("No volver a preguntar") no muestra nada y pide ir a Ajustes', async () => {
    const p = pasos({ concedido: false, puedePreguntar: false }, true);
    await expect(pedirPermiso(p)).resolves.toBe('bloqueado');
    expect(p.explicar).not.toHaveBeenCalled();
  });

  it('los avisos están en español', () => {
    expect(AVISOS.camara.titulo).toBe('Habilitar cámara');
    expect(AVISOS.galeria.mensaje).toMatch(/Si no aceptas, se cancelará esta acción/);
  });

  it('conLimite corta una espera que tarda demasiado', async () => {
    jest.useFakeTimers();
    const lenta = new Promise((r) => setTimeout(r, 60_000));
    const espera = conLimite(lenta, 10_000, 'GPS sin respuesta');
    jest.advanceTimersByTime(10_001);
    await expect(espera).rejects.toThrow('GPS sin respuesta');
    jest.useRealTimers();
  });
});
