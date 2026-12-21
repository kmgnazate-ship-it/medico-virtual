/** Pruebas del módulo de consultas y del GPS con un proveedor FALSO (principios D y L). */
import { esquemaEdicion } from '@/module/consultas/logica/esquemaConsulta';
import { armarConsulta, enlaceMapa, formatearFecha } from '@/module/consultas/logica/consultaUrl';
import { SINTOMAS_CATALOGO } from '@/module/consultas/logica/sintomasData';
import { ErrorPeriferico, traducirPermiso } from '@/module/perifericos/logica/permisos';
import { obtenerPosicionActual, type ProveedorUbicacion } from '@/module/perifericos/servicios/ubicacion';
import { validar } from '@/module/cuentas/logica/esquemas';

describe('armarConsulta', () => {
  it('sin filtros no agrega nada', () => expect(armarConsulta()).toBe(''));
  it('limpia el texto y agrega urgencia y página', () => {
    expect(armarConsulta({ texto: '  fiebre ', urgencia: 'alta', pagina: 2 })).toBe('?search=fiebre&urgencia=alta&page=2');
  });
  it('la página 1 no se envía', () => expect(armarConsulta({ pagina: 1 })).toBe(''));
});

describe('utilidades', () => {
  it('enlace de Google Maps', () => {
    expect(enlaceMapa(-0.22, -78.51)).toBe('https://www.google.com/maps?q=-0.22,-78.51');
  });
  it('fecha inválida devuelve texto vacío', () => expect(formatearFecha('no-es-fecha')).toBe(''));
});

describe('catálogo de síntomas', () => {
  it('toda urgencia alta es síntoma mayor (misma regla que el backend)', () => {
    SINTOMAS_CATALOGO.filter((s) => s.urgencia === 'alta').forEach((s) => expect(s.esMayor).toBe(true));
  });
});

describe('validación de la edición', () => {
  it('rechaza notas de más de 500 caracteres', () => {
    const r = validar(esquemaEdicion, { urgencia: 'baja', notas: 'x'.repeat(501) });
    expect(r.errores?.notas).toBe('Máximo 500 caracteres.');
  });
  it('rechaza una urgencia inexistente', () => {
    expect(validar(esquemaEdicion, { urgencia: 'rapida', notas: '' }).errores?.urgencia).toBeDefined();
  });
});

describe('permisos y GPS', () => {
  it('traduce los tres estados del permiso', () => {
    expect(traducirPermiso(true, true)).toBe('concedido');
    expect(traducirPermiso(false, true)).toBe('denegado');
    expect(traducirPermiso(false, false)).toBe('bloqueado');
  });

  const falso = (permiso: 'concedido' | 'denegado' | 'bloqueado', falla = false): ProveedorUbicacion => ({
    pedirPermiso: async () => permiso,
    leerPosicion: async () => {
      if (falla) throw new Error('sin señal');
      return { latitud: -0.2202, longitud: -78.5122 }; // Quito
    },
  });

  it('con permiso devuelve la posición', async () => {
    await expect(obtenerPosicionActual(falso('concedido'))).resolves.toEqual({ latitud: -0.2202, longitud: -78.5122 });
  });

  it('bloqueado indica ir a Ajustes', async () => {
    const error = await obtenerPosicionActual(falso('bloqueado')).catch((e: ErrorPeriferico) => e);
    expect(error).toBeInstanceOf(ErrorPeriferico);
    expect((error as ErrorPeriferico).irAAjustes).toBe(true);
  });

  it('denegado da un mensaje claro sin ir a Ajustes', async () => {
    const error = (await obtenerPosicionActual(falso('denegado')).catch((e) => e)) as ErrorPeriferico;
    expect(error.irAAjustes).toBe(false);
    expect(error.message).toMatch(/sin GPS/);
  });

  it('GPS apagado da un mensaje claro', async () => {
    await expect(obtenerPosicionActual(falso('concedido', true))).rejects.toThrow(/ubicación del teléfono/);
  });
});
