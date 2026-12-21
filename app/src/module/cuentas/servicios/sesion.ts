/** Raíz de composición de la sesión: une el gestor con SecureStore y la API real. */
import { GestorSesion } from '@/module/cuentas/logica/gestorSesion';
import { servicioCuentasHttp } from '@/module/cuentas/servicios/servicioCuentasHttp';
import { almacenSeguro } from '@/module/cuentas/almacen/tokens';

export const gestorSesion = new GestorSesion(almacenSeguro, (refresh) => servicioCuentasHttp.renovar(refresh));
