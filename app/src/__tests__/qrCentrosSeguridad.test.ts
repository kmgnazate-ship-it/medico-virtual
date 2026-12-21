/** Pruebas: lector QR, centros de emergencia cercanos (sin internet: servidor falso) y cierre en segundo plano. */
import { codigoQrDeSintoma, interpretarQr } from '@/module/consultas/logica/qr';
import { SINTOMAS_CATALOGO } from '@/module/consultas/logica/sintomasData';
import { excedioSegundoPlano, segundosSegundoPlano } from '@/module/cuentas/logica/inactividad';
import {
  buscarCentrosCercanos,
  consultaOverpass,
  distanciaKm,
  enlaces,
  formatearDistancia,
  interpretarOverpass,
  type Buscador,
} from '@/module/perifericos/logica/centrosSalud';

describe('lector de códigos QR', () => {
  it('reconoce el código de un síntoma de Hestia', () => {
    const r = interpretarQr(codigoQrDeSintoma('fiebre'));
    expect(r.tipo).toBe('sintoma');
    expect(r.tipo === 'sintoma' && r.sintoma.id).toBe('fiebre');
    expect(interpretarQr('hestia://sintoma/pecho').tipo).toBe('sintoma');
  });

  it('detecta enlaces', () => {
    expect(interpretarQr('https://medlineplus.gov/spanish/fever.html')).toEqual({
      tipo: 'url',
      url: 'https://medlineplus.gov/spanish/fever.html',
    });
  });

  it('reconoce un síntoma dentro de un texto libre (con tildes)', () => {
    const r = interpretarQr('Paciente refiere DOLOR DE CABEZA desde ayer');
    expect(r.tipo === 'sintoma' && r.sintoma.id).toBe('cabeza');
  });

  it('cualquier otro texto se ofrece como nota', () => {
    expect(interpretarQr('Cita el lunes a las 10').tipo).toBe('texto');
  });
});

describe('catálogo con guía y artículos', () => {
  it('cada síntoma tiene guía, artículos con https y palabras clave', () => {
    for (const s of SINTOMAS_CATALOGO) {
      expect(s.guia.length).toBeGreaterThanOrEqual(3);
      expect(s.articulos.length).toBeGreaterThanOrEqual(2);
      s.articulos.forEach((a) => expect(a.url).toMatch(/^https:\/\/(medlineplus\.gov\/spanish|pubmed\.ncbi\.nlm\.nih\.gov)\//));
      expect(s.palabrasClave.length).toBeGreaterThan(0);
    }
  });
});

const QUITO = { latitud: -0.2202, longitud: -78.5122 };

const RESPUESTA = {
  elements: [
    { type: 'node', lat: -0.25, lon: -78.52, tags: { name: 'Hospital Lejano', amenity: 'hospital' } },
    { type: 'way', center: { lat: -0.221, lon: -78.513 }, tags: { name: 'Hospital Cercano', emergency: 'yes', phone: '+593 2 000 0000' } },
    { type: 'node', lat: -0.2215, lon: -78.5125, tags: { name: 'Hospital Cercano' } },
    { type: 'node', lat: -0.23, lon: -78.515, tags: {} },
    { type: 'node', tags: { name: 'Sin coordenadas' } },
  ],
};

describe('centros de emergencia cercanos', () => {
  it('calcula distancias reales (Quito a Guayaquil ≈ 270 km)', () => {
    const km = distanciaKm(QUITO, { latitud: -2.1894, longitud: -79.8891 });
    expect(km).toBeGreaterThan(250);
    expect(km).toBeLessThan(290);
  });

  it('ordena por distancia, quita repetidos y descarta los que no tienen coordenadas', () => {
    const centros = interpretarOverpass(RESPUESTA, QUITO);
    expect(centros.map((c) => c.nombre)).toEqual(['Hospital Cercano', 'Centro de salud sin nombre', 'Hospital Lejano']);
    expect(centros[0].emergencias).toBe(true);
    expect(centros[0].telefono).toBe('+593 2 000 0000');
  });

  it('arma la consulta del mapa con el radio y la ubicación', () => {
    expect(consultaOverpass(QUITO, 10000)).toContain('around:10000,-0.2202,-78.5122');
  });

  it('si el primer servidor falla usa el alterno', async () => {
    const buscador = jest
      .fn<ReturnType<Buscador>, Parameters<Buscador>>()
      .mockRejectedValueOnce(new Error('caído'))
      .mockResolvedValueOnce({ ok: true, json: async () => RESPUESTA } as Response);
    const centros = await buscarCentrosCercanos(QUITO, buscador);
    expect(centros[0].nombre).toBe('Hospital Cercano');
    expect(buscador).toHaveBeenCalledTimes(2);
  });

  it('sin internet da un mensaje claro', async () => {
    const buscador: Buscador = async () => {
      throw new Error('Network request failed');
    };
    await expect(buscarCentrosCercanos(QUITO, buscador)).rejects.toThrow(/Revisa tu internet/);
  });

  it('enlaces de Google Maps y distancias legibles', () => {
    expect(enlaces.comoLlegar({ latitud: -0.22, longitud: -78.51 })).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=-0.22,-78.51',
    );
    expect(formatearDistancia(0.45)).toBe('450 m');
    expect(formatearDistancia(3.27)).toBe('3,3 km');
  });
});

describe('cierre de sesión en segundo plano', () => {
  it('cierra si la app estuvo minimizada más del límite', () => {
    expect(excedioSegundoPlano(1000, 1000 + 31_000, 30_000)).toBe(true);
    expect(excedioSegundoPlano(1000, 1000 + 10_000, 30_000)).toBe(false);
    expect(excedioSegundoPlano(null, 99_999, 30_000)).toBe(false);
  });

  it('segundos configurables (mínimo 5, por defecto 15)', () => {
    expect(segundosSegundoPlano('10')).toBe(10);
    expect(segundosSegundoPlano('2')).toBe(15);
    expect(segundosSegundoPlano(undefined)).toBe(15);
  });
});

import { consultaArticulos } from '@/module/articulos/servicios/servicioArticulos';
import { esperaPara } from '@/module/compartido/api/clienteHttp';

describe('biblioteca de artículos', () => {
  it('arma la búsqueda con texto, síntoma y tipo', () => {
    expect(consultaArticulos()).toBe('');
    expect(consultaArticulos({ texto: ' migraña ', sintoma: 'cabeza', tipo: 'guia' })).toBe(
      '?search=migra%C3%B1a&sintoma=cabeza&tipo=guia',
    );
  });
});

describe('tiempo de espera del servidor', () => {
  it('en la red local espera poco; en Render (HTTPS) espera a que despierte', () => {
    expect(esperaPara('http://192.168.1.21:8000/api/consultas/')).toBe(12000);
    expect(esperaPara('https://medico-virtual-api.onrender.com/api/consultas/')).toBe(70000);
  });
});
