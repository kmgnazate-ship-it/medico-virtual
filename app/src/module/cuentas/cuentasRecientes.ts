/**
 * CUENTAS RECIENTES EN ESTE TELÉFONO (para cambiar de cuenta rápido).
 * Solo se guarda usuario y correo: NUNCA contraseñas ni tokens de otras cuentas.
 */
import * as SecureStore from 'expo-secure-store';

export interface CuentaReciente {
  username: string;
  email: string;
}

const CLAVE = 'hestia.cuentas';
export const MAXIMO_CUENTAS = 5;

/** Pone la cuenta al inicio, sin repetirla, y deja como máximo 5 (función pura). */
export function agregarCuenta(lista: CuentaReciente[], cuenta: CuentaReciente): CuentaReciente[] {
  const sinRepetir = lista.filter((c) => c.username !== cuenta.username);
  return [cuenta, ...sinRepetir].slice(0, MAXIMO_CUENTAS);
}

export const almacenCuentas = {
  async leer(): Promise<CuentaReciente[]> {
    try {
      const texto = await SecureStore.getItemAsync(CLAVE);
      const datos: unknown = texto ? JSON.parse(texto) : [];
      return Array.isArray(datos)
        ? datos.filter((c): c is CuentaReciente => typeof c?.username === 'string').slice(0, MAXIMO_CUENTAS)
        : [];
    } catch {
      return [];
    }
  },
  async guardar(lista: CuentaReciente[]) {
    await SecureStore.setItemAsync(CLAVE, JSON.stringify(lista));
  },
};
