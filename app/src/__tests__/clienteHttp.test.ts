/** Pruebas del cliente HTTP: errores de la API, sin conexión y 401 -> renovar -> repetir. */
import { configurarAutorizacion, crearError, ErrorApi, peticion } from '@/module/compartido/api/clienteHttp';

const respuesta = (status: number, cuerpo?: unknown) =>
  ({ status, ok: status >= 200 && status < 300, text: async () => (cuerpo === undefined ? '' : JSON.stringify(cuerpo)) }) as Response;

describe('crearError', () => {
  it('usa "detail" cuando el backend lo envía', () => {
    expect(crearError(404, { detail: 'La consulta solicitada no existe.' }).message).toBe(
      'La consulta solicitada no existe.',
    );
  });
  it('aplana los errores por campo (400)', () => {
    const error = crearError(400, { sintoma: ['Este campo es requerido.'], latitud: ['Muy grande.'] });
    expect(error.campos).toEqual({ sintoma: 'Este campo es requerido.', latitud: 'Muy grande.' });
  });
  it('503 explica que la base no está disponible', () => {
    expect(crearError(503, { detail: 'x' }).message).toMatch(/base de datos/);
  });
});

describe('peticion', () => {
  const fetchOriginal = global.fetch;
  afterEach(() => {
    global.fetch = fetchOriginal;
    configurarAutorizacion(null);
  });

  it('servidor apagado: ErrorApi con estado null y mensaje claro (la app no se cierra)', async () => {
    global.fetch = jest.fn().mockRejectedValue(new TypeError('Network request failed'));
    const error = (await peticion('/consultas/').catch((e) => e)) as ErrorApi;
    expect(error).toBeInstanceOf(ErrorApi);
    expect(error.estado).toBeNull();
    expect(error.message).toMatch(/No hay conexión/);
  });

  it('token vencido: renueva una vez y repite la petición con el token nuevo', async () => {
    let acceso = 'viejo';
    const renovar = jest.fn(async () => {
      acceso = 'nuevo';
      return true;
    });
    configurarAutorizacion({ obtenerAcceso: () => acceso, renovar, alSesionExpirada: jest.fn() });
    const fetchFalso = jest
      .fn()
      .mockResolvedValueOnce(respuesta(401, { detail: 'Token inválido' }))
      .mockResolvedValueOnce(respuesta(200, { count: 0, results: [] }));
    global.fetch = fetchFalso;

    const datos = await peticion<{ count: number }>('/consultas/');

    expect(datos.count).toBe(0);
    expect(renovar).toHaveBeenCalledTimes(1);
    const cabeceras = fetchFalso.mock.calls[1][1].headers as Record<string, string>;
    expect(cabeceras.Authorization).toBe('Bearer nuevo');
  });

  it('si no se puede renovar, avisa que la sesión expiró', async () => {
    const alSesionExpirada = jest.fn();
    configurarAutorizacion({ obtenerAcceso: () => 'x', renovar: async () => false, alSesionExpirada });
    global.fetch = jest.fn().mockResolvedValue(respuesta(401, { detail: 'Token inválido' }));
    await expect(peticion('/consultas/')).rejects.toThrow(/sesión expiró/);
    expect(alSesionExpirada).toHaveBeenCalled();
  });

  it('DELETE 204 sin contenido no falla', async () => {
    global.fetch = jest.fn().mockResolvedValue(respuesta(204));
    await expect(peticion('/consultas/1/', { metodo: 'DELETE' })).resolves.toBeUndefined();
  });
});
