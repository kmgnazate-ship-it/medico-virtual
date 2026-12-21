/** Pruebas de cuentas: validación de formularios, gestor de sesión e inactividad (sin pantalla). */
import { esquemaLogin, esquemaRegistro, validar } from '@/module/cuentas/logica/esquemas';
import { GestorSesion } from '@/module/cuentas/logica/gestorSesion';
import { crearTemporizadorInactividad, minutosInactividad, type Reloj } from '@/module/cuentas/logica/inactividad';
import { normalizarUsuario } from '@/module/cuentas/servicios/servicioCuentasHttp';
import type { AlmacenTokens, Tokens } from '@/module/cuentas/almacen/tokens';

describe('esquemas de validación', () => {
  it('login vacío muestra un error por campo', () => {
    const r = validar(esquemaLogin, { username: ' ', password: '' });
    expect(r.errores).toEqual({ username: 'Escribe tu usuario.', password: 'Escribe tu contraseña.' });
  });

  it('registro válido pasa', () => {
    const r = validar(esquemaRegistro, {
      username: 'ariel',
      email: 'ariel@correo.com',
      password: 'Clave-Segura-9',
      confirmar: 'Clave-Segura-9',
    });
    expect(r.errores).toBeNull();
  });

  it('registro detecta correo inválido, contraseña corta y confirmación distinta', () => {
    const r = validar(esquemaRegistro, { username: 'a b', email: 'no-es-correo', password: '123', confirmar: 'x' });
    expect(Object.keys(r.errores ?? {})).toEqual(expect.arrayContaining(['username', 'email', 'password']));
    const r2 = validar(esquemaRegistro, {
      username: 'ariel',
      email: 'a@b.com',
      password: 'Clave-Segura-9',
      confirmar: 'otra-clave-99',
    });
    expect(r2.errores?.confirmar).toBe('Las contraseñas no coinciden.');
  });

  it('el usuario se normaliza a minúsculas', () => {
    expect(normalizarUsuario('  Jerome ')).toBe('jerome');
  });
});

function almacenMemoria(): AlmacenTokens & { guardado: Tokens | null } {
  return {
    guardado: null,
    async leer() {
      return this.guardado;
    },
    async guardar(t) {
      this.guardado = t;
    },
    async borrar() {
      this.guardado = null;
    },
  };
}

describe('GestorSesion', () => {
  it('si varias peticiones reciben 401 a la vez, renueva UNA sola vez', async () => {
    const almacen = almacenMemoria();
    const renovar = jest.fn(async () => ({ access: 'nuevo', refresh: 'r2' }));
    const gestor = new GestorSesion(almacen, renovar);
    await gestor.iniciar({ access: 'viejo', refresh: 'r1' });

    const resultados = await Promise.all([gestor.renovar(), gestor.renovar(), gestor.renovar()]);

    expect(resultados).toEqual([true, true, true]);
    expect(renovar).toHaveBeenCalledTimes(1);
    expect(gestor.obtenerAcceso()).toBe('nuevo');
    expect(almacen.guardado).toEqual({ access: 'nuevo', refresh: 'r2' });
  });

  it('si la renovación falla devuelve false; cerrar borra los tokens', async () => {
    const almacen = almacenMemoria();
    const gestor = new GestorSesion(almacen, async () => {
      throw new Error('refresh vencido');
    });
    await gestor.iniciar({ access: 'a', refresh: 'r' });
    expect(await gestor.renovar()).toBe(false);
    await gestor.cerrar();
    expect(gestor.estaAutenticado()).toBe(false);
    expect(almacen.guardado).toBeNull();
  });

  it('restaura la sesión guardada al abrir la app', async () => {
    const almacen = almacenMemoria();
    almacen.guardado = { access: 'a', refresh: 'r' };
    const gestor = new GestorSesion(almacen, jest.fn());
    expect(await gestor.restaurar()).toBe(true);
  });
});

/** Reloj falso: permite "adelantar el tiempo" sin esperar de verdad. */
function relojFalso() {
  let ahora = 0;
  let tareas: { id: number; cuando: number; fn: () => void }[] = [];
  let siguienteId = 1;
  const reloj: Reloj & { avanzar(ms: number): void } = {
    ahora: () => ahora,
    programar: (fn, ms) => {
      const id = siguienteId++;
      tareas.push({ id, cuando: ahora + ms, fn });
      return id;
    },
    cancelar: (id) => {
      tareas = tareas.filter((t) => t.id !== id);
    },
    avanzar(ms) {
      ahora += ms;
      const vencidas = tareas.filter((t) => t.cuando <= ahora);
      tareas = tareas.filter((t) => t.cuando > ahora);
      vencidas.forEach((t) => t.fn());
    },
  };
  return reloj;
}

describe('cierre por inactividad', () => {
  it('cierra la sesión tras el límite sin interacción', () => {
    const reloj = relojFalso();
    const alVencer = jest.fn();
    const t = crearTemporizadorInactividad(5 * 60_000, alVencer, reloj);
    t.iniciar();
    reloj.avanzar(4 * 60_000);
    expect(alVencer).not.toHaveBeenCalled();
    reloj.avanzar(60_000);
    expect(alVencer).toHaveBeenCalledTimes(1);
  });

  it('cada toque reinicia la cuenta', () => {
    const reloj = relojFalso();
    const alVencer = jest.fn();
    const t = crearTemporizadorInactividad(60_000, alVencer, reloj);
    t.iniciar();
    reloj.avanzar(50_000);
    t.registrarActividad();
    reloj.avanzar(50_000);
    expect(alVencer).not.toHaveBeenCalled();
  });

  it('al volver del segundo plano después del límite, cierra la sesión', () => {
    const reloj = relojFalso();
    const alVencer = jest.fn();
    const t = crearTemporizadorInactividad(60_000, alVencer, reloj);
    t.iniciar();
    reloj.cancelar(1); // Simula que el temporizador no corrió con la app minimizada.
    reloj.avanzar(120_000);
    t.alVolverAlFrente();
    expect(alVencer).toHaveBeenCalledTimes(1);
  });

  it('detenido (sin sesión) no cierra nada', () => {
    const reloj = relojFalso();
    const alVencer = jest.fn();
    const t = crearTemporizadorInactividad(1000, alVencer, reloj);
    t.iniciar();
    t.detener();
    reloj.avanzar(5000);
    expect(alVencer).not.toHaveBeenCalled();
  });

  it('minutos configurables con valor por defecto de 5', () => {
    expect(minutosInactividad('2')).toBe(2);
    expect(minutosInactividad(undefined)).toBe(5);
    expect(minutosInactividad('abc')).toBe(5);
  });
});
