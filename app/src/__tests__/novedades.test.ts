/** Pruebas de las funciones nuevas: cuestionario, voz, fotos (proveedor falso) y cuentas recientes. */
import { agregarCuenta } from '@/module/cuentas/almacen/cuentasRecientes';
import { SINTOMAS_CATALOGO } from '@/module/consultas/logica/sintomasData';
import {
  evaluarTriaje,
  PREGUNTAS_TRIAJE,
  respuestasParaGuardar,
  todasRespondidas,
  type Respuestas,
} from '@/module/consultas/logica/triaje';
import { MAXIMO_FOTO, obtenerFoto, type ProveedorFotos } from '@/module/perifericos/servicios/fotos';
import { ErrorPeriferico } from '@/module/perifericos/logica/permisos';
import { textoUltimaConsulta } from '@/module/perifericos/servicios/voz';

const leve = SINTOMAS_CATALOGO.find((s) => !s.esMayor)!;
const mayor = SINTOMAS_CATALOGO.find((s) => s.esMayor)!;
const todoNo: Respuestas = Object.fromEntries(PREGUNTAS_TRIAJE.map((p) => [p.id, false]));

describe('cuestionario de triaje', () => {
  it('síntoma leve y todo "no": cuidarse en casa', () => {
    const r = evaluarTriaje(leve, todoNo);
    expect(r.nivel).toBe('casa');
    expect(r.urgencia).toBe('baja');
    expect(r.esMayor).toBe(false);
  });

  it('una señal de alarma (respirar) es emergencia aunque el síntoma sea leve', () => {
    const r = evaluarTriaje(leve, { ...todoNo, respirar: true });
    expect(r.nivel).toBe('emergencia');
    expect(r.urgencia).toBe('alta');
    expect(r.mensaje).toMatch(/911/);
  });

  it('fiebre alta o síntomas que no mejoran: ir al médico', () => {
    const r = evaluarTriaje(leve, { ...todoNo, duracion: true });
    expect(r.nivel).toBe('medico');
    expect(r.urgencia).toBe('media');
    expect(r.mensaje).toMatch(/no puede tratarlo/);
  });

  it('un síntoma mayor siempre manda al médico con urgencia alta', () => {
    const r = evaluarTriaje(mayor, todoNo);
    expect(r.nivel).toBe('medico');
    expect(r.urgencia).toBe('alta');
  });

  it('detecta preguntas sin responder y guarda las respuestas en texto', () => {
    expect(todasRespondidas({ respirar: false })).toBe(false);
    expect(todasRespondidas(todoNo)).toBe(true);
    const guardadas = respuestasParaGuardar({ ...todoNo, fiebre: true });
    expect(Object.values(guardadas)).toContain('sí');
    expect(Object.keys(guardadas)).toHaveLength(PREGUNTAS_TRIAJE.length);
  });
});

describe('voz de la última consulta', () => {
  it('arma una frase con el síntoma, la fecha y el consejo', () => {
    const texto = textoUltimaConsulta({
      sintoma: 'Fiebre alta',
      urgencia: 'alta',
      es_mayor: true,
      recomendacion: 'Acude al médico.',
      creado_en: '2026-12-20T20:37:00-05:00',
    });
    expect(texto).toMatch(/^Tu última consulta fue: Fiebre alta\./);
    expect(texto).toMatch(/Urgencia alta/);
    expect(texto).toMatch(/acudas al médico/);
  });
});

describe('fotos de galería y cámara', () => {
  const falso = (
    permiso: 'concedido' | 'denegado' | 'bloqueado',
    uri: string | null = 'file:///foto.jpg',
    tamanos: number[] = [1000],
  ): ProveedorFotos & { comprimir: jest.Mock } => {
    let intento = 0;
    return {
      pedirPermiso: async () => permiso,
      elegir: async () => uri,
      comprimir: jest.fn(async () => 'data:image/jpeg;base64,' + 'A'.repeat(tamanos[Math.min(intento++, tamanos.length - 1)])),
    };
  };

  it('con permiso devuelve la imagen comprimida', async () => {
    await expect(obtenerFoto('galeria', falso('concedido'))).resolves.toMatch(/^data:image\/jpeg;base64,/);
  });

  it('si el usuario cancela devuelve null', async () => {
    await expect(obtenerFoto('camara', falso('concedido', null))).resolves.toBeNull();
  });

  it('permiso bloqueado indica ir a Ajustes', async () => {
    const error = (await obtenerFoto('galeria', falso('bloqueado')).catch((e) => e)) as ErrorPeriferico;
    expect(error.irAAjustes).toBe(true);
  });

  it('si la foto pesa mucho la comprime más', async () => {
    const proveedor = falso('concedido', 'file:///grande.jpg', [MAXIMO_FOTO + 10, 5000]);
    await expect(obtenerFoto('galeria', proveedor)).resolves.toBeTruthy();
    expect(proveedor.comprimir).toHaveBeenCalledTimes(2);
  });
});

describe('cuentas recientes', () => {
  it('pone la última cuenta primero, sin repetir y máximo 5', () => {
    let lista = [1, 2, 3, 4, 5].map((n) => ({ username: `u${n}`, email: `u${n}@x.ec` }));
    lista = agregarCuenta(lista, { username: 'u3', email: 'u3@x.ec' });
    expect(lista.map((c) => c.username)).toEqual(['u3', 'u1', 'u2', 'u4', 'u5']);
    lista = agregarCuenta(lista, { username: 'nuevo', email: 'n@x.ec' });
    expect(lista).toHaveLength(5);
    expect(lista[0].username).toBe('nuevo');
  });
});

import { fogataDeNivel, fogataDeUrgencia, preguntasPara } from '@/module/consultas/logica/triaje';

describe('preguntas según el síntoma y el sexo', () => {
  const ids = (sintoma: string, sexo: 'hombre' | 'mujer') => preguntasPara(sintoma, sexo).map((p) => p.id);

  it('a un hombre no se le pregunta por embarazo; a una mujer sí', () => {
    expect(ids('gripe', 'hombre')).not.toContain('embarazo');
    expect(ids('gripe', 'mujer')).toContain('embarazo');
  });

  it('cada síntoma trae sus propias preguntas primero', () => {
    expect(ids('cabeza', 'hombre').slice(0, 3)).toEqual(['peor', 'neuro', 'cuello']);
    expect(ids('estomago', 'mujer')).toEqual(expect.arrayContaining(['vomito', 'diarrea', 'derecha']));
    expect(ids('pecho', 'hombre')).not.toContain('vomito');
  });

  it('una respuesta "sí" en una pregunta propia del síntoma puede ser emergencia', () => {
    const pecho = SINTOMAS_CATALOGO.find((s) => s.id === 'pecho')!;
    const preguntas = preguntasPara('pecho', 'hombre');
    const respuestas = Object.fromEntries(preguntas.map((p) => [p.id, p.id === 'irradia']));
    expect(evaluarTriaje(pecho, respuestas, preguntas).nivel).toBe('emergencia');
  });

  it('el sexo se guarda junto con las respuestas', () => {
    const preguntas = preguntasPara('gripe', 'mujer');
    const respuestas = Object.fromEntries(preguntas.map((p) => [p.id, false]));
    const guardadas = respuestasParaGuardar(respuestas, preguntas, 'mujer');
    expect(guardadas.Sexo).toBe('Mujer');
    expect(Object.keys(guardadas)).toHaveLength(preguntas.length + 1);
  });
});

describe('fogata de Hestia', () => {
  it('encendida = bien, media = estable, apagada = grave', () => {
    expect(fogataDeNivel('casa')).toBe('encendida');
    expect(fogataDeNivel('medico')).toBe('media');
    expect(fogataDeNivel('emergencia')).toBe('apagada');
    expect(fogataDeUrgencia('baja')).toBe('encendida');
    expect(fogataDeUrgencia('alta')).toBe('apagada');
  });
});
