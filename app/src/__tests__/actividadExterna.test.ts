/** La cámara, la galería o un enlace NO deben activar el bloqueo por segundo plano. */
import { actividadExterna } from '@/module/compartido/utilidades/actividadExterna';

describe('actividad externa', () => {
  it('se marca antes de abrir la cámara y se limpia al volver', () => {
    expect(actividadExterna.estaActiva()).toBe(false);
    actividadExterna.marcar();
    expect(actividadExterna.estaActiva()).toBe(true);
    actividadExterna.limpiar();
    expect(actividadExterna.estaActiva()).toBe(false);
  });
});
