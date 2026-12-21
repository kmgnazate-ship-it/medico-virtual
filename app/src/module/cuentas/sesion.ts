/** Raíz de composición de la sesión: une el gestor con SecureStore y la API real. */
import { GestorSesion } from './gestorSesion';
import { servicioCuentasHttp } from './servicioCuentasHttp';
import { almacenSeguro } from './tokens';

export const gestorSesion = new GestorSesion(almacenSeguro, (refresh) => servicioCuentasHttp.renovar(refresh));
