/** Llamadas a la API de cuentas de Django. */
import { ErrorApi, peticion } from '@/module/compartido/api/clienteHttp';

import type { Tokens } from '@/module/cuentas/almacen/tokens';

export interface Usuario {
  id: number;
  username: string;
  email: string;
  is_staff: boolean;
}

export interface DatosRegistro {
  username: string;
  email: string;
  password: string;
}

/** Igual que en el backend: el usuario se guarda en minúsculas ("Ana" = "ana"). */
export const normalizarUsuario = (username: string) => username.trim().toLowerCase();

export const servicioCuentasHttp = {
  async iniciarSesion(username: string, password: string): Promise<Tokens> {
    try {
      return await peticion<Tokens>('/auth/token/', {
        metodo: 'POST',
        cuerpo: { username: normalizarUsuario(username), password },
        publica: true,
      });
    } catch (error) {
      // 400/401 = credenciales incorrectas. 429 (bloqueo) y errores de red pasan tal cual.
      if (error instanceof ErrorApi && (error.estado === 400 || error.estado === 401)) {
        throw new ErrorApi('Usuario o contraseña incorrectos.', error.estado);
      }
      throw error;
    }
  },

  registrar(datos: DatosRegistro): Promise<Usuario> {
    return peticion<Usuario>('/auth/registro/', {
      metodo: 'POST',
      cuerpo: { ...datos, username: normalizarUsuario(datos.username), email: datos.email.trim() },
      publica: true,
    });
  },

  renovar(refresh: string): Promise<Tokens> {
    return peticion<Tokens>('/auth/token/refrescar/', { metodo: 'POST', cuerpo: { refresh }, publica: true });
  },

  yo(): Promise<Usuario> {
    return peticion<Usuario>('/auth/yo/');
  },
};
